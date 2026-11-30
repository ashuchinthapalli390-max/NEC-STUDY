export const programs = [
  ["B.Tech", ["R23", "R26", "R20", "R19", "R16"]],
  ["M.Tech", ["R25", "R24", "R19"]]
];

export function regulationId(degree, regulation) {
  return degree.replace(".", "").toLowerCase() + "-" + regulation.toLowerCase();
}

export function materialOptions(degree, regulation) {
  const id = regulationId(degree, regulation);
  return [
    {id:"study", label:"Study materials", hint:id === "btech-r23" ? "Browse notes and question papers" : "Coming soon", href:id === "btech-r23" ? "/subjects/" : null},
    {id:"syllabus", label:"Syllabus / Topics", hint:"Browse CSE subjects and units", href:"/syllabus/" + id + "/"},
    {id:"tenglish", label:"Tenglish explained PDFs", hint:"Coming soon", href:null}
  ];
}
