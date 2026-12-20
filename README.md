# Rethinking EV Charging Station Recommendation

The project page of the 2027 master's thesis *Rethinking EV Charging Station Recommendation: The Role of Nearby Amenities and User Context* by Lam Lee, Graduate School of SW·AI Convergence, Korea University. Advisor: Prof. SeongKu Kang.

## Preview

Open `index.html` in a browser. Nothing has to be installed or built.

## Files

| Path | Content |
|---|---|
| `index.html` | All texts and the layout of the page |
| `assets/css/base.css` | Colors, font, tabs, shared parts and small screens |
| `assets/css/sections.css` | The look of single sections, in the order of the page |
| `assets/js/app.js` | Tabs, maps and charts |
| `assets/js/view.js` | Fills the values into `index.html` |
| `assets/data/sites.js` | Charging sites, places around them, ratings |
| `assets/data/drivers.js` | Drivers per ZIP code and the labels of the driver maps |
| `assets/data/embedding.js` | The 16 axes of the user embedding |
| `assets/data/results.js` | Results of the models and the two driver cases |
| `assets/data/shap.js` | SHAP values of the two charts |
| `assets/img/` | Maps, the tab icon and the picture for shared links (`share.jpg`) |
| `assets/fonts/` | Figtree |

## Data

The page holds totals and group means only. It has no driver IDs and no charging records. ZIP codes with fewer than five drivers are not named.

## Sources

- Charging data: City of Palo Alto open data
- Map data: © OpenStreetMap contributors, available under the Open Database License
- Font: Figtree, SIL Open Font License (`assets/fonts/OFL.txt`)
