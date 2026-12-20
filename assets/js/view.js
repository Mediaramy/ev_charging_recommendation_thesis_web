/*
 * A small view layer for this page, with no build step and no library.
 *
 * index.html holds the page in <template id="page">. In it:
 *   {{ name }}                     shows a value from ThesisPage.renderVals() in app.js
 *   <x-for each="{{ list }}" as="item">  repeats its content for every entry of a list
 *   <x-if test="{{ flag }}">       shows its content only while the value is true
 *   on:click="{{ action }}"        runs a function
 *
 * View.setState() changes the state and fills the page again. Elements that stay on the page are
 * updated in place, so transitions and scroll positions are kept.
 */
(function () {
  const HOLES = /\{\{\s*([\w$.]+)\s*\}\}/g;
  const ONE_HOLE = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/;
  const read = (path, scope) => path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), scope);
  const hole = (text, scope) => read(text.match(ONE_HOLE)[1], scope);
  const fill = (text, scope) =>
    text.replace(HOLES, (_, path) => {
      const value = read(path, scope);
      return value == null ? '' : String(value);
    });

  // A copy of some template nodes on the page, with a list of functions that bring it up to date.
  class Block {
    // It is filled in before it joins the page, so the browser never sees an unfilled {{ value }}.
    constructor(source, before, scope) {
      this.updates = [];
      const holder = source[0] ? source[0].ownerDocument.createDocumentFragment() : document.createDocumentFragment();
      source.forEach((node) => holder.appendChild(node.cloneNode(true)));
      this.nodes = [...holder.childNodes].map((node) => this.bind(node));
      this.update(scope);
      before.parentNode.insertBefore(holder, before);
    }

    update(scope) {
      this.updates.forEach((run) => run(scope));
    }

    remove() {
      this.nodes.forEach((node) => {
        if (node.blocks) node.blocks.forEach((block) => block.remove());
        node.remove();
      });
    }

    bind(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.data.includes('{{')) this.bindText(node);
        return node;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return node;
      const tag = node.localName;
      if (tag === 'x-for' || tag === 'x-if') return this.bindBlocks(node, tag === 'x-for');
      [...node.attributes].forEach((attribute) => {
        if (attribute.value.includes('{{')) this.bindAttribute(node, attribute.name, attribute.value);
      });
      [...node.childNodes].forEach((child) => this.bind(child));
      return node;
    }

    bindText(node) {
      const text = node.data;
      let last = null;
      this.updates.push((scope) => {
        const next = fill(text, scope);
        if (next !== last) node.data = last = next;
      });
    }

    bindAttribute(node, name, text) {
      if (name.startsWith('on:')) {
        let action = null;
        node.removeAttribute(name);
        node.addEventListener(name.slice(3), (event) => action && action(event));
        this.updates.push((scope) => (action = hole(text, scope)));
        return;
      }
      let last = null;
      this.updates.push((scope) => {
        const next = fill(text, scope);
        if (next !== last) node.setAttribute(name, (last = next));
      });
    }

    // <x-for> and <x-if> give way to an invisible marker. Their copies stand right before it.
    bindBlocks(node, isList) {
      const source = [...node.childNodes];
      const value = node.getAttribute(isList ? 'each' : 'test');
      const name = node.getAttribute('as');
      const marker = node.ownerDocument.createComment('');
      const blocks = (marker.blocks = []);
      node.replaceWith(marker);
      this.updates.push((scope) => {
        const result = hole(value, scope);
        const scopes = isList ? (result || []).map((item) => ({ ...scope, [name]: item })) : result ? [scope] : [];
        while (blocks.length > scopes.length) blocks.pop().remove();
        scopes.forEach((own, i) => (blocks[i] ? blocks[i].update(own) : blocks.push(new Block(source, marker, own))));
      });
      return marker;
    }
  }

  window.View = class View {
    mount(template, target) {
      const end = target.appendChild(document.createComment(''));
      this.block = new Block([...template.content.childNodes], end, this.renderVals());
      this.componentDidMount();
    }

    // Changes made one after the other are shown together.
    setState(changes) {
      Object.assign(this.state, changes);
      if (this.waiting) return;
      this.waiting = true;
      queueMicrotask(() => {
        this.waiting = false;
        this.block.update(this.renderVals());
        this.componentDidUpdate();
      });
    }
  };
})();
