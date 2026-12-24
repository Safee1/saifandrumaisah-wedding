// A made-up family far bigger than the real one, for layout tests: two
// households per side, many brothers and sisters, a third generation and
// long names.
const people = [];
const relationships = [];
let n = 0;

function person(id, name, side, extra = {}) {
  people.push({ id, name, side, is_kid: false, relation: null, ...extra });
  return id;
}
function link(from_person, to_person, type) {
  relationships.push({ id: "b" + ++n, from_person, to_person, type });
}
function couple(prefix, side, a, b) {
  const x = person(prefix + "a", a, side);
  const y = person(prefix + "b", b, side, { relation: "Great-uncle's daughter-in-law" });
  link(x, y, "spouse_of");
  return [x, y];
}
function children(parent, prefix, side, names, extra) {
  return names.map((name, i) => {
    const id = person(prefix + i, name, side, extra);
    link(parent, id, "parent_of");
    return id;
  });
}

const [dad] = couple("s-", "saif", "Abdurrahman", "Shahnawaz");
const [mum] = couple("r-", "rumaisah", "Mohammed", "Khadijah");
const saif = person("saif", "Saif", "saif");
const ruru = person("ruru", "Rumaisah", "rumaisah");
link(dad, saif, "parent_of");
link(mum, ruru, "parent_of");
link(saif, ruru, "spouse_of");
const mine = children(dad, "s-kid", "saif", ["Armani", "Haris", "Muhammad", "Kinza", "Amara", "Arisha", "Sulaiman", "Zahra"], { relation: "sibling" });
children(mum, "r-kid", "rumaisah", ["Umme", "Tayyibah", "Maryam"], { relation: "sibling" });

// brothers & sisters of both fathers, each with a family of their own
for (const [head, side, tag] of [[dad, "saif", "su"], [mum, "rumaisah", "ru"]]) {
  ["Imran", "Kamran", "Koukub"].forEach((name, i) => {
    const [u, w] = couple(tag + i, side, name, "Misbah");
    link(head, u, "sibling_of");
    const kids = children(u, tag + i + "k", side, ["Zaina", "Esa", "Keyaan", "Raess", "Abdul-Rahman"], { relation: "Great-uncle's grand-daughter" });
    const spouse = person(tag + i + "ks", "Christopher", side, { relation: "cousin-in-law" });
    link(kids[0], spouse, "spouse_of");
    children(kids[0], tag + i + "g", side, ["Little one", "Little one", "Little one"], { is_kid: true });
    void w;
  });
}
// married brothers and sisters in the main picture open as folds
for (const i of [6, 7]) {
  const s = person("in" + i, "Alexandra", "saif", { relation: "sibling-in-law" });
  link(mine[i], s, "spouse_of");
  children(mine[i], "nib" + i, "saif", ["Yusuf", "Ibrahim", "Fatimah"], { relation: "niece or nephew" });
}
person("lone1", "Auntie Noor", "saif");
person("lone2", "Uncle Tariq", "saif");
person("lone3", "Sana", "saif");

export const BIG_PEOPLE = people;
export const BIG_RELATIONSHIPS = relationships;
