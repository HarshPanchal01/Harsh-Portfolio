// Every stop on Toronto's subway Line 1, in order, where it really is.
// The TTC publishes the positions as open data. They were turned into the map's
// own units, 8 to a kilometre: x goes east, and z goes south.
// Contains information licensed under the Open Government Licence – Toronto.

export const stops = [
  { name: "Finch", x: 1, z: -98.5 },
  { name: "North York Centre", x: 0.7, z: -87 },
  { name: "Sheppard-Yonge", x: 0.5, z: -80.7 },
  { name: "York Mills", x: 0.4, z: -65.3 },
  { name: "Lawrence", x: -0.6, z: -49.3 },
  { name: "Eglinton", x: -2.2, z: -31 },
  { name: "Davisville", x: -2.3, z: -24.1 },
  { name: "St Clair", x: -1.6, z: -15.3 },
  { name: "Summerhill", x: -1.2, z: -10.3 },
  { name: "Rosedale", x: -0.6, z: -4.8 },
  { name: "Bloor-Yonge", x: 0, z: 0.8 },
  { name: "Wellesley", x: 0.3, z: 5.4 },
  { name: "College", x: -0.1, z: 9.7 },
  { name: "TMU", x: 0.4, z: 13.6 },
  { name: "Queen", x: 0.7, z: 17.1 },
  { name: "King", x: 1, z: 20.5 },
  { name: "Union", x: -2, z: 22.5 },
  { name: "St Andrew", x: -3.7, z: 19.7 },
  { name: "Osgoode", x: -4.2, z: 16.4 },
  { name: "St Patrick", x: -4.5, z: 13.2 },
  { name: "Queen's Park", x: -5, z: 8.3 },
  { name: "Museum", x: -5.5, z: 2.1 },
  { name: "St George", x: -9.3, z: 0.4 },
  { name: "Spadina", x: -12.4, z: -2 },
  { name: "Dupont", x: -12.7, z: -6.3 },
  { name: "St Clair West", x: -16.4, z: -16.3 },
  { name: "Cedarvale", x: -26.7, z: -32.5 },
  { name: "Glencairn", x: -27.8, z: -40.4 },
  { name: "Lawrence West", x: -28.6, z: -46.6 },
  { name: "Yorkdale", x: -29.2, z: -55.3 },
  { name: "Wilson", x: -29, z: -64.1 },
  { name: "Sheppard West", x: -34.2, z: -78.9 },
  { name: "Downsview Park", x: -43.6, z: -83.7 },
  { name: "Finch West", x: -49.4, z: -95.3 },
  { name: "York University", x: -53.2, z: -104.5 },
  { name: "Pioneer Village", x: -58.7, z: -108 },
  { name: "Highway 407", x: -66.4, z: -115.6 },
  { name: "Vaughan Metropolitan Centre", x: -67.2, z: -125.4 },
] as const;

/** The name of a stop. A job with a misspelled one won't build. */
export type Stop = (typeof stops)[number]["name"];

/** Where trains say they're going: towards the first stop, or the last */
export const ends = ["Finch", "Vaughan"] as const;
