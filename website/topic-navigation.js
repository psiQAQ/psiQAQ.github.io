// Fragment links can stay on the current article. Close Quartz's mobile drawer before scrolling.
function followOldBookmark() {
  if (!location.hash) return
  let id
  try {
    id = decodeURIComponent(location.hash.slice(1))
  } catch {
    return
  }
  const marker = document.getElementById(id)
  if (!marker?.hasAttribute("data-topic-bookmark")) return
  const link = marker.nextElementSibling
  if (link?.matches("a[href]")) location.replace(link.href)
}

followOldBookmark()
window.addEventListener("hashchange", followOldBookmark)

document.addEventListener("click", (event) => {
  const link = event.target.closest?.(".topic-nav a")
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const button = link.closest(".explorer").querySelector(".mobile-explorer")
  if (button.getAttribute("aria-expanded") === "true" && button.getClientRects().length) button.click()
})
