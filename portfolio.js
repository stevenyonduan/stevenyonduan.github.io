function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function mediaItem(item) {
  if (item.type === "youtube") {
    const player = element("iframe");
    player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}`;
    player.title = item.alt || "YouTube project demo";
    player.loading = "lazy";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.allow = "encrypted-media; picture-in-picture";
    player.allowFullscreen = true;
    return player;
  }

  if (item.type === "video") {
    const video = element("video");
    video.src = item.src;
    video.controls = true;
    video.preload = "metadata";
    video.playsInline = true;
    video.setAttribute("aria-label", item.alt || item.caption || "Project demo");
    if (item.poster) video.poster = item.poster;
    if (item.captions) {
      const track = element("track");
      track.kind = "captions";
      track.src = item.captions;
      track.srclang = "en";
      track.label = "English";
      video.append(track);
    }
    return video;
  }

  const image = element("img");
  image.src = item.src;
  image.alt = item.alt || "";
  image.loading = "lazy";
  image.decoding = "async";
  return image;
}

function galleryArrows(frame, title, move) {
  for (const [offset, label] of [[-1, "Previous"], [1, "Next"]]) {
    const button = element("button", `gallery-arrow ${label.toLowerCase()}`);
    button.type = "button";
    button.setAttribute("aria-label", `${label} slide for ${title}`);
    button.addEventListener("click", () => move(offset));
    frame.append(button);
  }
}

function markCurrent(buttons, active) {
  buttons.forEach((button, index) => {
    if (index === active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}

function expandedGallery(items, title, select, move) {
  const dialog = element("dialog", "gallery-dialog");
  dialog.setAttribute("aria-label", `${title} screenshot gallery`);
  const header = element("div", "gallery-dialog-header");
  const close = element("button", "gallery-close", "Close");
  close.type = "button";
  close.autofocus = true;
  close.addEventListener("click", () => dialog.close());
  header.append(element("h3", "", title), close);

  const frame = element("div", "gallery-dialog-frame");
  const viewport = element("div", "media-content");
  frame.append(viewport);
  galleryArrows(frame, title, move);

  const caption = element("p", "gallery-dialog-caption");
  caption.setAttribute("aria-live", "polite");
  const strip = element("div", "gallery-thumbnails");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", "Screenshot thumbnails");
  const buttons = items.map((item, index) => {
    const button = element("button", "gallery-thumbnail");
    button.type = "button";
    button.setAttribute("aria-label", `Slide ${index + 1}: ${item.caption || item.alt || "Screenshot"}`);
    const image = mediaItem(item);
    image.alt = "";
    button.append(image);
    button.addEventListener("click", () => select(index));
    strip.append(button);
    return button;
  });

  dialog.append(header, frame, caption, strip);
  dialog.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });

  function show(index, label) {
    const image = mediaItem(items[index]);
    image.loading = "eager";
    viewport.replaceChildren(image);
    caption.textContent = label;
    markCurrent(buttons, index);
    buttons[index].scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  return { dialog, show };
}

function gallery(items, title) {
  const figure = element("figure", "gallery");
  const frame = element("div", "media-frame");
  const viewport = element("div", "media-content");
  const legend = element("figcaption", "media-legend");
  const caption = element("span", "media-caption");
  legend.append(caption);
  frame.append(viewport);
  figure.append(frame, legend);

  let active = 0;
  const dots = [];
  let expanded;
  let trigger;
  const move = offset => show(active + offset);

  function show(index) {
    active = (index + items.length) % items.length;
    const item = items[active];
    (trigger || viewport).replaceChildren(mediaItem(item));
    caption.textContent = items.length === 1
      ? item.caption || ""
      : [`${active + 1} / ${items.length}`, item.caption].filter(Boolean).join(" · ");
    legend.hidden = !caption.textContent;
    markCurrent(dots, active);
    if (expanded?.dialog.open) expanded.show(active, caption.textContent);
  }

  if (items.length > 1) {
    figure.setAttribute("aria-label", `${title} media`);
    caption.setAttribute("aria-live", "polite");
    galleryArrows(frame, title, move);
    if (items.every(item => item.type !== "video" && item.type !== "youtube")) {
      trigger = element("button", "gallery-expand");
      trigger.type = "button";
      trigger.setAttribute("aria-label", `Expand ${title} screenshots`);
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.addEventListener("click", () => {
        if (!expanded) {
          expanded = expandedGallery(items, title, show, move);
          figure.insertBefore(expanded.dialog, legend);
        }
        expanded.dialog.showModal();
        expanded.show(active, caption.textContent);
      });
      viewport.append(trigger);
    }

    const pagination = element("div", "gallery-dots");
    items.forEach((_, index) => {
      const dot = element("button", "gallery-dot");
      dot.type = "button";
      dot.setAttribute("aria-label", `Slide ${index + 1} for ${title}`);
      dot.addEventListener("click", () => show(index));
      dots.push(dot);
      pagination.append(dot);
    });
    legend.prepend(pagination);
  }

  show(0);
  return figure;
}

function projectRow(project) {
  const row = element("article", "project");
  row.id = project.id;
  const info = element("div", "project-info");
  const heading = element("h3", "", project.title);
  if (project.media?.length) row.append(gallery(project.media, project.title));
  else row.classList.add("project-text-only");

  if (project.status) info.append(element("p", "project-status", project.status));
  info.append(heading);
  if (project.favorite) {
    const favorite = element("aside", "project-favorite");
    const icon = element("span", "favorite-icon", "★");
    icon.setAttribute("aria-hidden", "true");
    const label = element("p", "favorite-label");
    label.append(icon, document.createTextNode("My personal favorite"));
    favorite.append(label, element("p", "favorite-note", project.favorite));
    info.append(favorite);
  }
  info.append(element("p", "description", project.description));

  if (project.stack?.length) {
    info.append(element("p", "stack", project.stack.join(" · ")));
  }

  if (project.links?.length) {
    const links = element("ul", "project-links");
    for (const link of project.links) {
      const item = element("li");
      const anchor = element("a", "", link.label);
      anchor.href = link.url;
      if (["Open live app", "Open live website", "GitHub", "Watch on YouTube"].includes(link.label)) {
        anchor.target = "_blank";
        anchor.rel = "noopener";
      }
      item.append(anchor);
      links.append(item);
    }
    info.append(links);
  }

  row.append(info);
  return row;
}

async function renderProjects() {
  const status = document.querySelector("#load-status");

  try {
    const response = await fetch("projects.json?v=10", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Project list returned ${response.status}`);
    const projects = await response.json();

    for (const [id, featured] of [["featured", true], ["projects", false]]) {
      const target = document.getElementById(id);
      const rows = projects.filter(project => Boolean(project.featured) === featured);
      target.replaceChildren(...rows.map(projectRow));
      target.closest("section").hidden = rows.length === 0;
    }

    status.hidden = true;
  } catch (error) {
    status.textContent = "Projects couldn’t load. You can still find my work on GitHub.";
    console.error(error);
  }
}

const portrait = document.querySelector(".portrait img");
if (portrait.dataset.src) {
  portrait.addEventListener("load", () => {
    portrait.hidden = false;
    portrait.nextElementSibling.hidden = true;
  }, { once: true });
  portrait.src = portrait.dataset.src;
}

renderProjects();
