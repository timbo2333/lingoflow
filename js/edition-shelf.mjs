import { jacket, firstBook, fadeCover } from "./edition-covers.mjs";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// All three slots share a centre. Sample the moving jackets before changing
// any children so a second turn starts exactly where the first one left off.
function captureSlots(buttons) {
  if (reduce() || !window.DOMMatrix || !buttons[0].animate || !buttons[0].getAnimations) return;
  const matrix = node => {
    const value = getComputedStyle(node).transform;
    return value === "none" ? new DOMMatrix() : new DOMMatrix(value);
  };
  const slots = buttons.map(button => {
    const target = matrix(button);
    const cover = button.firstElementChild;
    return { cover, target, current: cover && target.multiply(matrix(cover)) };
  });
  for (const { cover } of slots) {
    cover?.getAnimations().forEach(animation => {
      if (animation.id === "edJacket") animation.cancel();
    });
  }
  return slots;
}

function slideJacket(cover, slots, index, direction) {
  const origin = slots[index + direction];
  const from = origin?.cover === cover
    ? { transform: slots[index].target.inverse().multiply(origin.current).toString() }
    : { transform: "translateX(" + direction * 24 + "%)", opacity: .25 };
  cover.animate([from, { transform:"none", opacity:1 }], {
    id:"edJacket", duration:300, easing:"cubic-bezier(.2,.72,.18,1)"
  });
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
    const slots = direction ? captureSlots(buttons) : null;
    pick.hidden = primary;
    start.disabled = false;
    stack.parentElement.classList.toggle("browsing", !primary);
    buttons.forEach((button, i) => {
      const book = order[(index + i - 1 + order.length) % order.length];
      if (button.firstChild?.dataset.cover !== book.id || button.dataset.title !== book.titleEn ||
          button.dataset.level !== (book.level || "")) {
        const moving = slots?.[i + direction]?.cover;
        button.replaceChildren(moving?.dataset.cover === book.id
          ? moving : jacket(book, i === 1 ? "lead" : "neighbor"));
        button.dataset.title = book.titleEn;
        button.dataset.level = book.level || "";
      }
      button.disabled = false;
      button.setAttribute("aria-label", (i === 1 ? "阅读" : "翻到") + "《" + book.titleEn + "》");
      if (slots) slideJacket(button.firstElementChild, slots, i, direction);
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
  const turn = () => fadeCover(buttons[1].firstChild);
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
