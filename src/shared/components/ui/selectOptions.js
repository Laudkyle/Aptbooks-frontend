import { Children, Fragment } from 'react';

const textOf = (node) => {
  if (Array.isArray(node)) return node.map(textOf).join('');
  return ['string', 'number'].includes(typeof node) ? String(node) : '';
};

/** The options written as <option> children, or null when there is anything else among them. */
export function optionsOf(children) {
  const options = [];
  for (const child of Children.toArray(children)) {
    if (child?.type === Fragment) {
      const inner = optionsOf(child.props.children);
      if (!inner) return null;
      options.push(...inner);
    } else if (child?.type === 'option' && !child.props.disabled) {
      const label = textOf(child.props.children);
      options.push({ value: child.props.value ?? label, label });
    } else {
      return null;
    }
  }
  return options;
}
