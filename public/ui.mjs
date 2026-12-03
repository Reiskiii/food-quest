export function el(tag, className="", ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

export function button(label, onClick, className="pill") {
  const node = el("button",className,label);
  node.type = "button";
  node.addEventListener("click",onClick);
  return node;
}

export function link(label, url) {
  const node = el("a","source-link",label+" ↗");
  node.href = url;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}

export function field(label, control) {
  return el("label","field",el("span","",label),control);
}

export function select(options,selected,change) {
  const node = el("select");
  for (const [value,label] of options) {
    const option = el("option","",label);
    option.value = value;
    node.append(option);
  }
  node.value = selected;
  node.addEventListener("change",() => change(node.value));
  return node;
}
