/* SETX keeps each operation small and explicit so the set logic is easy to follow. */
const OPERATIONS = {
  union: {
    name: 'Union', symbol: 'A ∪ B', notation: 'A ∪ B', regions: ['a-only', 'intersection', 'b-only'],
    formula: String.raw`A \cup B = \{x \mid x \in A \text{ or } x \in B\}`,
    plainFormula: 'A ∪ B = { x | x ∈ A or x ∈ B }',
    definition: 'The union gathers every distinct element that appears in either set.',
    detail: 'A result contains each element once, even when it appears in both sets.',
    hint: 'Both circles are highlighted: an element can belong to A, B, or both.'
  },
  intersection: {
    name: 'Intersection', symbol: 'A ∩ B', notation: 'A ∩ B', regions: ['intersection'],
    formula: String.raw`A \cap B = \{x \mid x \in A \text{ and } x \in B\}`,
    plainFormula: 'A ∩ B = { x | x ∈ A and x ∈ B }',
    definition: 'The intersection keeps only the elements shared by A and B.',
    detail: 'An element appears here only when it belongs to both sets.',
    hint: 'Only the shared middle region is highlighted.'
  },
  difference: {
    name: 'Difference', symbol: 'A − B', notation: 'A \setminus B', regions: ['a-only'],
    formula: String.raw`A - B = \{x \mid x \in A \text{ and } x \notin B\}`,
    plainFormula: 'A − B = { x | x ∈ A and x ∉ B }',
    definition: 'The difference keeps elements in A and removes anything that also belongs to B.',
    detail: 'Order matters: this asks which elements A has that B does not.',
    hint: 'Only the A-exclusive region is highlighted.'
  },
  reverseDifference: {
    name: 'Reverse difference', symbol: 'B − A', notation: 'B \\setminus A', regions: ['b-only'],
    formula: String.raw`B - A = \{x \mid x \in B \text{ and } x \notin A\}`,
    plainFormula: 'B − A = { x | x ∈ B and x ∉ A }',
    definition: 'The reverse difference keeps elements in B and removes anything that also belongs to A.',
    detail: 'Order matters: this asks which elements B has that A does not.',
    hint: 'Only the B-exclusive region is highlighted.'
  },
  symmetricDifference: {
    name: 'Symmetric difference', symbol: 'A △ B', notation: 'A \triangle B', regions: ['a-only', 'b-only'],
    formula: String.raw`A \triangle B = (A - B) \cup (B - A)`,
    plainFormula: 'A △ B = (A − B) ∪ (B − A)',
    definition: 'The symmetric difference keeps elements that belong to exactly one of the two sets.',
    detail: 'It combines both one-sided differences and leaves out the intersection.',
    hint: 'The two exclusive regions are highlighted; the shared region is left out.'
  },
  subset: {
    name: 'Subset', symbol: 'A ⊆ B', notation: 'A \subseteq B', regions: [],
    formula: String.raw`A \subseteq B \iff \forall x\,(x \in A \to x \in B)`,
    plainFormula: 'A ⊆ B ⇔ ∀x (x ∈ A → x ∈ B)',
    definition: 'A is a subset of B when every element of A is also an element of B.',
    detail: 'The empty set is a subset of every set because it has no elements that violate the condition.',
    hint: 'A logical check is shown instead of highlighting a Venn region.'
  },
  equality: {
    name: 'Equality', symbol: 'A = B', notation: 'A = B', regions: [],
    formula: String.raw`A = B \iff A \subseteq B \text{ and } B \subseteq A`,
    plainFormula: 'A = B ⇔ A ⊆ B and B ⊆ A',
    definition: 'Two sets are equal when they contain exactly the same elements.',
    detail: 'Element order does not matter, and repeated entries do not change a set.',
    hint: 'A logical check is shown instead of highlighting a Venn region.'
  },
  cartesianProduct: {
    name: 'Cartesian product', symbol: 'A × B', notation: 'A \times B', regions: [],
    formula: String.raw`A \times B = \{(a,b) \mid a \in A \text{ and } b \in B\}`,
    plainFormula: 'A × B = { (a, b) | a ∈ A and b ∈ B }',
    definition: 'The Cartesian product pairs each element of A with every element of B, in that order.',
    detail: 'The first coordinate comes from A and the second comes from B.',
    hint: 'Each A element is paired with every B element in an ordered pair.'
  }
};

const elements = {
  inputA: document.querySelector('#set-a-input'),
  inputB: document.querySelector('#set-b-input'),
  error: document.querySelector('#error-message'),
  countA: document.querySelector('#count-a'),
  countB: document.querySelector('#count-b'),
  countResult: document.querySelector('#count-result'),
  countResultLabel: document.querySelector('#result-count-label'),
  output: document.querySelector('#result-output'),
  explanation: document.querySelector('#result-explanation'),
  formula: document.querySelector('#math-formula'),
  detail: document.querySelector('#math-detail'),
  operationName: document.querySelector('#result-operation-name'),
  operationSymbol: document.querySelector('#result-symbol'),
  operationPill: document.querySelector('#visual-operation'),
  visualHint: document.querySelector('#visual-hint'),
  diagramNote: document.querySelector('#diagram-note'),
  vennStage: document.querySelector('#venn-stage'),
  vennSvg: document.querySelector('#venn-svg'),
  logicVisual: document.querySelector('#logic-visual'),
  productVisual: document.querySelector('#product-visual'),
  state: document.querySelector('#result-state'),
  dedupe: document.querySelector('#dedupe-note')
};

let lastCalculation = null;

function selectedOperation() {
  return document.querySelector('input[name="operation"]:checked')?.value || 'union';
}

// Trim comma-separated entries, reject missing entries, and retain first-seen order.
function parseSet(raw, label) {
  const text = raw.trim();
  if (!text) return { error: `${label} is empty. Enter one or more elements, or type ∅ for the empty set.` };
  if (text === '∅' || text === '{}' || text.toLowerCase() === 'empty') return { values: [], duplicates: 0 };

  const parts = text.split(',').map(value => value.trim());
  if (parts.some(value => !value)) return { error: `${label} has an empty item. Separate complete elements with commas, for example: 1, 2, 3.` };

  const values = [];
  const seen = new Set();
  let duplicates = 0;
  for (const value of parts) {
    if (seen.has(value)) duplicates += 1;
    else { seen.add(value); values.push(value); }
  }
  return { values, duplicates };
}

function calculate(key, a, b) {
  const bSet = new Set(b);
  const aSet = new Set(a);
  switch (key) {
    case 'union': return { kind: 'set', values: [...a, ...b.filter(value => !aSet.has(value))] };
    case 'intersection': return { kind: 'set', values: a.filter(value => bSet.has(value)) };
    case 'difference': return { kind: 'set', values: a.filter(value => !bSet.has(value)) };
    case 'reverseDifference': return { kind: 'set', values: b.filter(value => !aSet.has(value)) };
    case 'symmetricDifference': return { kind: 'set', values: [...a.filter(value => !bSet.has(value)), ...b.filter(value => !aSet.has(value))] };
    case 'subset': {
      const missing = a.filter(value => !bSet.has(value));
      return { kind: 'boolean', value: missing.length === 0, missing };
    }
    case 'equality': {
      const same = a.length === b.length && a.every(value => bSet.has(value));
      return { kind: 'boolean', value: same, onlyA: a.filter(value => !bSet.has(value)), onlyB: b.filter(value => !aSet.has(value)) };
    }
    case 'cartesianProduct': return { kind: 'product', pairs: a.flatMap(first => b.map(second => [first, second])) };
    default: throw new Error(`Unknown operation: ${key}`);
  }
}

function setText(values) {
  return values.length ? `{ ${values.join(', ')} }` : '∅';
}

function setExplanation(key, a, b, result) {
  switch (key) {
    case 'union': return `The union combines ${a.length} element${a.length === 1 ? '' : 's'} from A and ${b.length} from B, keeping shared elements just once.`;
    case 'intersection': return result.values.length ? `${result.values.length} element${result.values.length === 1 ? ' is' : 's are'} shared by both sets.` : 'No elements are shared, so the intersection is the empty set.';
    case 'difference': return result.values.length ? `${result.values.length} element${result.values.length === 1 ? ' remains' : 's remain'} in A after removing all elements that also occur in B.` : 'Every element of A also occurs in B, so no elements remain in A − B.';
    case 'reverseDifference': return result.values.length ? `${result.values.length} element${result.values.length === 1 ? ' remains' : 's remain'} in B after removing all elements that also occur in A.` : 'Every element of B also occurs in A, so no elements remain in B − A.';
    case 'symmetricDifference': return result.values.length ? `${result.values.length} element${result.values.length === 1 ? ' belongs' : 's belong'} to exactly one of the sets.` : 'The sets contain the same elements, so there are no elements in exactly one set.';
    case 'subset': return result.value ? 'Every element of A is present in B, so A is a subset of B.' : `A is not a subset of B because ${result.missing.length === 1 ? `${quote(result.missing[0])} is` : `${result.missing.map(quote).join(', ')} are`} missing from B.`;
    case 'equality': return result.value ? 'Both sets have the same members. Their order and any repeated input entries do not affect equality.' : 'The sets differ: at least one element belongs to only one of them.';
    case 'cartesianProduct': return result.pairs.length ? `Pair each of the ${a.length} element${a.length === 1 ? '' : 's'} in A with all ${b.length} element${b.length === 1 ? '' : 's'} in B. There are ${a.length} × ${b.length} = ${result.pairs.length} ordered pairs.` : 'At least one set is empty, so there are no ordered pairs in the Cartesian product.';
  }
}

function quote(value) {
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value) ? value : `“${value}”`;
}

function renderFormula(key) {
  const operation = OPERATIONS[key];
  window.MathJax?.typesetClear?.([elements.formula]);
  elements.formula.dataset.operation = key;
  elements.formula.textContent = operation.plainFormula;
  const typeset = () => {
    if (!window.MathJax?.typesetPromise || elements.formula.dataset.operation !== key) return;
    const formula = document.createElement('span');
    formula.textContent = `\\(${operation.formula}\\)`;
    elements.formula.replaceChildren(formula);
    window.MathJax.typesetPromise([elements.formula]).catch(() => {
      if (elements.formula.dataset.operation === key) elements.formula.textContent = operation.plainFormula;
    });
  };
  if (window.MathJax?.startup?.promise) window.MathJax.startup.promise.then(typeset).catch(() => {});
  else if (window.MathJax?.typesetPromise) typeset();
}

function drawDiagram(key, result = null) {
  const operation = OPERATIONS[key];
  elements.operationPill.textContent = operation.name;
  elements.visualHint.textContent = operation.hint;
  elements.vennSvg.setAttribute('aria-label', `${operation.name}: ${operation.hint}`);
  elements.vennStage.classList.toggle('hidden', key === 'subset' || key === 'equality' || key === 'cartesianProduct');
  elements.logicVisual.classList.toggle('hidden', key !== 'subset' && key !== 'equality');
  elements.productVisual.classList.toggle('hidden', key !== 'cartesianProduct');
  for (const region of document.querySelectorAll('.venn-region')) {
    region.classList.toggle('is-active', operation.regions.includes(region.dataset.region));
  }

  if (key === 'subset' || key === 'equality') {
    if (!result || result.kind !== 'boolean') {
      elements.logicVisual.innerHTML = `<div class="logic-badge">${key === 'subset' ? '⊆' : '='}</div><h3 class="logic-title">${operation.name} check</h3><div class="logic-expression">${operation.symbol}</div><p class="logic-explanation">Calculate to see whether this statement is true for your sets.</p>`;
    } else {
      elements.logicVisual.innerHTML = `<div class="logic-badge ${result.value ? 'is-true' : ''}">${result.value ? '✓' : '×'}</div><h3 class="logic-title">${operation.name}: ${result.value ? 'TRUE' : 'FALSE'}</h3><div class="logic-expression">${operation.symbol}</div><p class="logic-explanation">${escapeHtml(setExplanation(key, lastCalculation.a, lastCalculation.b, result))}</p>`;
    }
    elements.diagramNote.textContent = operation.name + ' is a logical check.';
  } else if (key === 'cartesianProduct') {
    drawProduct(result);
    elements.diagramNote.textContent = 'Each pair has its first element from A and its second from B.';
  } else {
    const shared = result?.kind === 'set' && result.values.length ? result.values.map(quote).join(', ') : '';
    document.querySelector('#venn-center-label').textContent = key === 'intersection' ? (shared.length > 13 ? `${shared.slice(0, 11)}…` : shared) : '';
    elements.diagramNote.textContent = operation.hint;
  }
}

function drawProduct(result) {
  if (!result || result.kind !== 'product') {
    elements.productVisual.innerHTML = '<div class="product-empty">Calculate to see the ordered pairs.</div>';
    return;
  }
  if (!result.pairs.length) {
    elements.productVisual.innerHTML = '<div class="product-heading"><span>FIRST COORDINATE · A</span><strong>A × B</strong><span>SECOND COORDINATE · B</span></div><div class="product-empty">∅ &nbsp; At least one set is empty.</div>';
    return;
  }
  const shown = result.pairs.slice(0, 36);
  const items = shown.map(([a, b]) => `<div class="product-pair"><span class="pair-a">${escapeHtml(a)}</span><span class="pair-arrow">→</span><span class="pair-b">${escapeHtml(b)}</span></div>`).join('');
  const note = result.pairs.length > shown.length ? `<p class="product-note">Showing ${shown.length} of ${result.pairs.length} pairs. The complete result appears below.</p>` : '<p class="product-note">Read each tile as (first element, second element).</p>';
  elements.productVisual.innerHTML = `<div class="product-heading"><span>FIRST COORDINATE · A</span><strong>A × B</strong><span>SECOND COORDINATE · B</span></div><div class="product-grid">${items}</div>${note}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function renderOutput(key, result) {
  elements.output.replaceChildren();
  if (result.kind === 'boolean') {
    const badge = document.createElement('code');
    badge.className = `boolean-result ${result.value ? 'is-true' : ''}`;
    badge.textContent = result.value ? 'TRUE' : 'FALSE';
    elements.output.append(badge);
  } else if (result.kind === 'set') {
    if (!result.values.length) {
      const empty = document.createElement('code'); empty.textContent = '∅'; elements.output.append(empty);
    } else {
      for (const value of result.values) { const chip = document.createElement('code'); chip.textContent = value; elements.output.append(chip); }
    }
  } else if (result.kind === 'product') {
    if (!result.pairs.length) {
      const empty = document.createElement('code'); empty.textContent = '∅'; elements.output.append(empty);
    } else {
      for (const [a, b] of result.pairs) { const chip = document.createElement('code'); chip.textContent = `(${a}, ${b})`; elements.output.append(chip); }
    }
  }
  elements.explanation.textContent = setExplanation(key, lastCalculation.a, lastCalculation.b, result);
}

function updateStats(a, b, result) {
  elements.countA.textContent = a.length;
  elements.countB.textContent = b.length;
  if (result.kind === 'set') {
    elements.countResult.textContent = result.values.length;
    elements.countResultLabel.textContent = 'Result elements';
  } else if (result.kind === 'boolean') {
    elements.countResult.textContent = result.value ? 'TRUE' : 'FALSE';
    elements.countResultLabel.textContent = 'Logical result';
  } else {
    elements.countResult.textContent = result.pairs.length;
    elements.countResultLabel.textContent = 'Ordered pairs';
  }
}

function showError(messages) {
  elements.error.replaceChildren();
  if (!messages.length) {
    elements.error.classList.add('hidden');
    elements.inputA.removeAttribute('aria-invalid');
    elements.inputB.removeAttribute('aria-invalid');
    return;
  }
  const list = document.createElement('ul');
  for (const message of messages) { const item = document.createElement('li'); item.textContent = message; list.append(item); }
  elements.error.append(list);
  elements.error.classList.remove('hidden');
}

function clearResult(message) {
  elements.countA.textContent = '—';
  elements.countB.textContent = '—';
  elements.countResult.textContent = '—';
  elements.output.innerHTML = `<span class="empty-result">${escapeHtml(message)}</span>`;
  elements.dedupe.classList.add('hidden');
  elements.dedupe.textContent = '';
  elements.state.classList.remove('is-calculated');
}

function runCalculation() {
  const parsedA = parseSet(elements.inputA.value, 'Set A');
  const parsedB = parseSet(elements.inputB.value, 'Set B');
  const errors = [parsedA.error, parsedB.error].filter(Boolean);
  elements.inputA.toggleAttribute('aria-invalid', Boolean(parsedA.error));
  elements.inputB.toggleAttribute('aria-invalid', Boolean(parsedB.error));
  showError(errors);
  if (errors.length) {
    lastCalculation = null;
    clearResult('Correct the set inputs, then calculate again.');
    elements.explanation.textContent = OPERATIONS[selectedOperation()].definition;
    elements.state.classList.remove('is-calculated');
    elements.state.innerHTML = '<i></i> Needs valid input';
    return;
  }

  const key = selectedOperation();
  const result = calculate(key, parsedA.values, parsedB.values);
  lastCalculation = { a: parsedA.values, b: parsedB.values, key, result };
  const operation = OPERATIONS[key];
  elements.operationName.textContent = operation.name;
  elements.operationSymbol.textContent = operation.symbol;
  elements.detail.textContent = operation.detail;
  elements.countResultLabel.textContent = 'Result size';
  renderOutput(key, result);
  updateStats(parsedA.values, parsedB.values, result);
  renderFormula(key);
  drawDiagram(key, result);
  const removed = parsedA.duplicates + parsedB.duplicates;
  elements.dedupe.textContent = removed ? `${removed} duplicate input ${removed === 1 ? 'entry was' : 'entries were'} removed.` : '';
  elements.dedupe.classList.toggle('hidden', removed === 0);
  elements.state.classList.add('is-calculated');
  elements.state.innerHTML = '<i></i> Result calculated';
}

function previewOperation() {
  const key = selectedOperation();
  const operation = OPERATIONS[key];
  elements.operationName.textContent = operation.name;
  elements.operationSymbol.textContent = operation.symbol;
  elements.explanation.textContent = operation.definition;
  elements.detail.textContent = operation.detail;
  elements.countResultLabel.textContent = key === 'subset' || key === 'equality' ? 'Logical result' : key === 'cartesianProduct' ? 'Ordered pairs' : 'Result elements';
  renderFormula(key);
  drawDiagram(key);
  if (lastCalculation && lastCalculation.key !== key) {
    lastCalculation = null;
    clearResult('Calculate to update the result for this operation.');
    elements.state.innerHTML = '<i></i> Ready to calculate';
  }
}

function resetLab() {
  elements.inputA.value = '';
  elements.inputB.value = '';
  document.querySelector('input[name="operation"][value="union"]').checked = true;
  lastCalculation = null;
  elements.countA.textContent = '—';
  elements.countB.textContent = '—';
  elements.countResult.textContent = '—';
  elements.countResultLabel.textContent = 'Result size';
  elements.output.innerHTML = '<span class="empty-result">Enter two sets and calculate to see your result.</span>';
  elements.explanation.textContent = OPERATIONS.union.definition;
  elements.operationName.textContent = OPERATIONS.union.name;
  elements.operationSymbol.textContent = OPERATIONS.union.symbol;
  elements.detail.textContent = OPERATIONS.union.detail;
  elements.dedupe.classList.add('hidden');
  elements.dedupe.textContent = '';
  showError([]);
  elements.state.classList.remove('is-calculated');
  elements.state.innerHTML = '<i></i> Ready to explore';
  renderFormula('union');
  drawDiagram('union');
}

document.querySelector('#calculate-button').addEventListener('click', runCalculation);
document.querySelector('#reset-button').addEventListener('click', resetLab);
document.querySelector('#example-button').addEventListener('click', () => {
  elements.inputA.value = '1, 2, 3, 4';
  elements.inputB.value = '3, 4, 5, 6';
  showError([]);
  lastCalculation = null;
  clearResult('Example sets loaded. Calculate to see the result.');
  elements.explanation.textContent = OPERATIONS[selectedOperation()].definition;
  elements.state.innerHTML = '<i></i> Ready to calculate';
  elements.inputA.focus();
});
document.querySelectorAll('input[name="operation"]').forEach(radio => radio.addEventListener('change', previewOperation));
for (const input of [elements.inputA, elements.inputB]) {
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    if (!elements.inputA.hasAttribute('aria-invalid') && !elements.inputB.hasAttribute('aria-invalid')) showError([]);
    if (lastCalculation) {
      lastCalculation = null;
      clearResult('Your set changed. Calculate again to refresh the result.');
      elements.explanation.textContent = OPERATIONS[selectedOperation()].definition;
      elements.state.innerHTML = '<i></i> Ready to calculate';
    }
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.target === elements.inputA || event.target === elements.inputB)) runCalculation();
});

previewOperation();
window.addEventListener('load', () => renderFormula(selectedOperation()), { once: true });
