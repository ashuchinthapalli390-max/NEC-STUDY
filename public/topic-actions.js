const search = document.querySelector("#filter");
if (search) {
  const cards = [...document.querySelectorAll("[data-topics]")];
  search.addEventListener("input", () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let visible = 0;
    for (const card of cards) {
      const text = (card.textContent + " " + card.dataset.topics).toLowerCase();
      card.hidden = !terms.every(term => text.includes(term));
      if (!card.hidden) visible++;
    }
    document.querySelector("#match-count").textContent = visible + " matching subjects";
  });
}
let library;
const sources = new Map();
function loadLibrary() {
  return library ||= new Promise((resolve,reject) => {
    const script = document.createElement("script");
    script.src = "/pdf-lib.min.js";
    script.onload = () => resolve(window.PDFLib.PDFDocument);
    script.onerror = () => {library = null; reject(Error("PDF library unavailable"));};
    document.head.append(script);
  });
}
document.addEventListener("click", async event => {
  const button = event.target.closest("button[data-file]");
  if (!button) return;
  const {file,start,end,name} = button.dataset;
  const status = button.closest(".unit").querySelector("[role=status]");
  button.disabled = true;
  status.textContent = "Preparing the selected syllabus pages…";
  try {
    const PDF = await loadLibrary();
    if (!sources.has(file)) sources.set(file, fetch(file).then(async r => {
      if (!r.ok) throw Error("Source unavailable");
      return PDF.load(await r.arrayBuffer());
    }).catch(error => {sources.delete(file);throw error;}));
    const source = await sources.get(file);
    const excerpt = await PDF.create();
    const pages = Array.from({length:Number(end)-Number(start)+1},(_,i)=>Number(start)-1+i);
    for (const page of await excerpt.copyPages(source,pages)) excerpt.addPage(page);
    excerpt.setTitle(name);
    const url = URL.createObjectURL(new Blob([await excerpt.save()],{type:"application/pdf"}));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name + ".pdf";
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent = "Your unit PDF is ready.";
  } catch {
    status.textContent = "Couldn’t prepare this excerpt. Use View PDF to open the source page, or download the full syllabus below.";
  } finally {button.disabled = false;}
});

