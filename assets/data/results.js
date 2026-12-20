window.THESIS = window.THESIS || {};

/* Thesis Tables 23 and 24: Recall@1, Recall@5, Recall@10, MRR and ROC-AUC for Phases 1 to 3, then the standard deviation of five runs. */
THESIS.models = [
  ["XGBoost", [0.06, 0.2633, 0.4655, 0.1833, 0.6385], [0.0636, 0.281, 0.4797, 0.1908, 0.6508], [0.1165, 0.4607, 0.6276, 0.2781, 0.7577], null],
  ["MLP", [0.0579, 0.2482, 0.4305, 0.1759, 0.6109], [0.061, 0.2665, 0.4693, 0.1856, 0.644], [0.1169, 0.4732, 0.6374, 0.2798, 0.7514], null],
  ["GraphSAGE", [0.0492, 0.2236, 0.4068, 0.1621, 0.5803], [0.1204, 0.4706, 0.6326, 0.2844, 0.7635], [0.1458, 0.4668, 0.6145, 0.3026, 0.7222], [0.0028, 0.0077, 0.0047, 0.0024, 0.0087]],
  ["MLP-Softmax", null, null, [0.1168, 0.4693, 0.6162, 0.2773, 0.7194], [0.0017, 0.0027, 0.0077, 0.0023, 0.0173]],
  ["GATv2", null, null, [0.1243, 0.4737, 0.6152, 0.2852, 0.7324], [0.0133, 0.0071, 0.0054, 0.01, 0.0103]],
  ["LightGCN", null, null, [0.1545, 0.4597, 0.5991, 0.3047, 0.7288], [0.001, 0.0038, 0.008, 0.0019, 0.0023]],
  ["MostPopular", null, null, [0.078, 0.1722, 0.3847, 0.1687, null], null],
];

/* Metric, value of a random ranking, description. */
THESIS.metrics = [
  ["Recall@1", 0.0303, "Share of test sessions in which the charger that was used is ranked first."],
  ["Recall@5", 0.1515, "Share of test sessions in which the charger that was used is in the top five."],
  ["Recall@10", 0.303, "Share of test sessions in which the charger that was used is in the top ten."],
  ["MRR", 0.1239, "Mean of one divided by the rank of the charger that was used. A higher place in the list counts more."],
  ["ROC-AUC", 0.5, "Probability that the charger that was used gets a higher score than one that was not."],
];

/* Driver cases A and D, thesis Tables 41 to 45. Sites by position in THESIS.sites: u share of test sessions, n test sessions, ans site that was used, m top five per phase, r Recall@5 per phase, p text. */
THESIS.cases = {
  "A": {"u": [[7, 100]], "n": 30, "ans": 7, "m": [[[6, 3], [1, 2]], [[6, 3], [1, 2]], [[7, 5]]], "r": [0.033, 0.1, 0.867], "p": ["All 30 test sessions were at Mitchell Park, a public-facility site next to a library.", "Distance points to Rinconada, the site nearest to the home ZIP code. Mitchell Park is left out.", "Nearby amenities alone do not change the list for this session.", "The profile of a driver who uses parks and schools moves all five recommendations to Mitchell Park."]},
  "D": {"u": [[4, 35], [0, 32], [1, 26], [3, 5], [7, 2]], "n": 57, "ans": 4, "m": [[[3, 3], [1, 2]], [[4, 5]], [[3, 3], [1, 2]]], "r": [0.263, 0.491, 0.316], "p": ["The 57 test sessions are spread over five sites. The session shown here was at Cambridge.", "Time and distance put downtown first. Cambridge is left out.", "With nearby amenities, all five recommendations move to Cambridge, the site that was used.", "User context brings the list back to downtown, and Cambridge is left out again."]},
};
