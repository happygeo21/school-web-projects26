// The workers that look for pages.

const { search } = require('../engine/search.js');

// Workers run the same engine script as this page. Without them the page does the work itself.
let crew;
function hire() {
  try {
    const url = URL.createObjectURL(
      new Blob([document.getElementById('engine').textContent, "\nrequire('worker.js');"], { type: 'text/javascript' }),
    );
    return Array.from(
      { length: Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)) },
      () => new Worker(url),
    );
  } catch {
    return [];
  }
}
let errand = 0;
let hurried = 0;
/** Someone is waiting: settle for what the current errand has found so far. */
const hurry = () => {
  hurried = errand;
  crew?.forEach((worker) => worker.postMessage({ id: errand }));
};
/** The best pages everyone could draw in `ms`, best first. A newer errand cancels this one. */
async function pagesFor(job) {
  const id = ++errand;
  crew ??= hire();
  const lists = await Promise.all(
    crew.map(
      (worker) =>
        new Promise((done) => {
          worker.addEventListener('message', function hear({ data }) {
            if (data.id === id) {
              worker.removeEventListener('message', hear);
              done(data.pages);
            }
          });
          worker.addEventListener(
            'error',
            () => {
              crew = crew.filter((w) => w !== worker);
              done([]);
            },
            { once: true },
          );
          worker.postMessage({ id, job });
        }),
    ),
  );
  const pages = crew.length
    ? lists.flat()
    : await search(
        job,
        () => errand === id,
        () => hurried === id,
      );
  return pages.sort((a, b) => a.score - b.score);
}

module.exports = { pagesFor, hurry };
