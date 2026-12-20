import { jacket, firstBook } from "./edition-covers.mjs";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The animation is a transient visual copy. Navigation and account checks run synchronously
// with the original click, never on an animation timer.
export function turnBook(element) {
  if (!element?.animate || reduce()) return;
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return;
  const sheet = element.cloneNode(true);
  sheet.classList.add("edTurning");
  Object.assign(sheet.style, { left:left+"px", top:top+"px", width:width+"px", height:height+"px" });
  document.body.append(sheet);
  const turn = sheet.animate([
    { transform:"perspective(1000px) rotateY(0deg)" },
    { transform:"perspective(1000px) rotateY(-75deg) scale(1.08)", opacity:.85, offset:.68 },
    { transform:"perspective(1000px) rotateY(-110deg)", opacity:0 }
  ], { duration:360, easing:"ease-in-out" });
  turn.onfinish = turn.oncancel = () => sheet.remove();
}

function sentence(text) {
  const first = text.trim().split(/(?<=[.!?])\s|\n/)[0];
  return first.length > 90 ? first.slice(0, 87).replace(/\s+\S*$/, "") + "…" : first;
}

export function homeShelf(root, read) {
  const find = selector => root.querySelector(selector);
  const stack = find(".edStack");
  const resume = find("#homeContinueReading");
  const resumeButton = find("#homeContinueButton");
  const start = find("#startFromFeatured");
  const pick = find("#edReadPick");
  const notice = find("#homeStarterNotice");
  const buttons = [...stack.querySelectorAll(".edVolume")];
  const early = ["lf-r2-a1-quiet-morning","lf-b002-last-train-home","lf-b002-coffee-with-a-stranger"];
  let books = [], current, lead, deferred, browsed = false;

  function render(direction = 0) {
    const continuing = !resume.hidden;
    const selected = continuing && resumeButton.dataset.articleId;
    const savedId = resumeButton.dataset.featuredId;
    const next = selected ? {
      ...books.find(item => item.id === savedId),
      id: savedId || selected,
      titleEn: find("#homeContinueTitle").textContent,
      content: find("#homeContinueExcerpt").textContent
    } : books.find(item => item.id === firstBook) || books[0];
    if (!next) {
      buttons.forEach(button => { button.replaceChildren(); button.disabled = true; });
      find("#homeStarterEnglish").textContent = find("#edPlace").textContent = find("#edQuote").textContent = "";
      find("#edListen").hidden = true;
      lead = current = undefined;
      return;
    }
    if (lead?.id !== next.id || !browsed) current = next;
    lead = next;
    const rest = books.filter(book => book.id !== lead.id);
    const order = [...new Set([lead, ...early.map(id => rest.find(book => book.id === id)),
      ...rest.filter(book => book.id !== "lf-b003-weekend-without-plans"),
      rest.find(book => book.id === "lf-b003-weekend-without-plans")].filter(Boolean))];
    const index = (Math.max(0, order.findIndex(item => item.id === current.id)) + direction + order.length) % order.length;
    current = order[index];
    const primary = !index;
    const useResume = continuing && primary;
    pick.hidden = primary;
    start.disabled = false;
    stack.parentElement.classList.toggle("browsing", !primary);
    buttons.forEach((button, i) => {
      const book = order[(index + i - 1 + order.length) % order.length];
      if (button.firstChild?.dataset.cover !== book.id || button.dataset.title !== book.titleEn ||
          button.dataset.level !== (book.level || "")) {
        button.replaceChildren(jacket(book, i === 1 ? "lead" : "neighbor"));
        button.dataset.title = book.titleEn;
        button.dataset.level = book.level || "";
      }
      button.disabled = false;
      button.setAttribute("aria-label", (i === 1 ? "阅读" : "翻到") + "《" + book.titleEn + "》");
      if (direction && button.firstChild.animate && !reduce()) {
        button.firstChild.animate([{opacity:.3, transform:"translateX("+direction*16+"%)"}, {opacity:1, transform:"none"}],
          { duration:290, easing:"ease-out" });
      }
    });
    find("#homeStarterEnglish").textContent = current.titleEn;
    find("#edPlace").textContent = useResume ? "继续阅读　/　" + find("#homeContinueMeta").textContent
      : (primary ? "为你选读" : "精选阅读") + "　/　" + current.level + " · " + current.minutes + " 分钟";
    find("#edQuote").textContent = sentence(current.content);
    find("#edListen").hidden = !find("#edQuote").textContent;
  }

  function step(direction) {
    if (!books.length || pick.disabled || start.disabled || resumeButton.disabled) return;
    browsed = true;
    notice.textContent = "";
    render(direction);
  }

  buttons[1].onclick = () => (current !== lead ? pick : resume.hidden ? start : resumeButton).click();
  find(".edPrev").onclick = buttons[0].onclick = () => step(-1);
  find(".edNext").onclick = buttons[2].onclick = () => step(1);
  stack.onkeydown = event => {
    if (["ArrowLeft","ArrowRight"].includes(event.key)) {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  let touch;
  stack.addEventListener("touchstart", event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive:true });
  stack.addEventListener("touchend", event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(end.clientY - touch.clientY)) {
      if (event.cancelable) event.preventDefault();
      step(dx < 0 ? 1 : -1);
    }
    touch = null;
  }, { passive:false });
  const turn = () => turnBook(buttons[1].firstChild);
  resumeButton.addEventListener("click", turn, true);
  for (const button of [pick, start]) {
    button.onclick = () => {
      if (!current || (button === start ? current !== lead || !resume.hidden : current === lead)) return;
      turn();
      read(button, notice, current);
    };
  }
  resume.addEventListener("editions:resume", () => {
    browsed = false;
    if (deferred) {
      books = deferred;
      deferred = undefined;
    }
    notice.textContent = "";
    render();
  });
  return (catalog, starter) => {
    if (!starter) return;
    const next = [starter, ...catalog.filter(a => a.content && a.id !== starter.id)];
    // A slow response must not change the target of either visible side cover.
    if (browsed) {
      deferred = next;
      return;
    }
    books = next;
    render();
  };
}
