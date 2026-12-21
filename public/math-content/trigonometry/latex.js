(() => {
  const functions = /(?<![A-Za-z])(?:arc(?:sin|cos|ctg|tg)|sin|cos|ctg|tg)(?![A-Za-z])/g;
  const commands = {
    π:'\\pi ', θ:'\\theta ', α:'\\alpha ', β:'\\beta ', ℝ:'\\mathbb{R}', ℤ:'\\mathbb{Z}',
    '∈':'\\in ', '∪':'\\cup ', '≤':'\\le ', '≥':'\\ge ', '≠':'\\ne ', '≈':'\\approx ',
    '±':'\\pm ', '∓':'\\mp ', '∞':'\\infty ', '→':'\\to ', '·':'\\cdot ', '−':'-', '°':'^{\\circ}',
    '²':'^{2}', '₁':'_{1}', '₂':'_{2}'
  };
  const atom = /(?:\d*πk?|√(?:\d+|\([^()]+\))|\d+(?:[.,]\d+)?|[abcuvxyz])/.source;
  const fraction = new RegExp('('+atom+')\\s*\\/\\s*('+atom+')(?![\\wπ])','g');

  // Older exercise-bank entries use compact Unicode notation.
  function toLatex(expression) {
    return expression.replace(fraction, '\\frac{$1}{$2}')
      .replace(/√\(([^()]+)\)|√(\d+)/g, (_,group,digits) => '\\sqrt{'+(group ?? digits)+'}')
      .replace(functions, name => '\\operatorname{'+name+'}')
      .replace(/[πθαβℝℤ∈∪≤≥≠≈±∓∞→·−°²₁₂]/g, char => commands[char])
      .replace(/(\d),(\d)/g,'$1{,}$2');
  }

  const candidate = /\\\((.+?)\\\)|[A-Za-z0-9πθαβℝℤ√∞()[\]{};|+\-−=∈∪≤≥<>≠≈±∓→·°²₁₂/), \t]+/g;
  const hasMath = /[πθαβℝℤ√∞=∈∪≤≥<>≠≈±∓→°²₁₂]|[\dπ]\/\d|\b(?:arcsin|arccos|arctg|arcctg|sin|cos|tg|ctg)\b|^\s*[abcuvxyztk]\s*$/;

  function format(node) {
    if (!node.parentElement || node.parentElement.closest('math, .math-inline, select, textarea, script, style, code')) return;
    const source = node.nodeValue;
    if (!source || (!hasMath.test(source) && !source.includes('\\('))) return;
    const output = document.createDocumentFragment();
    let offset = 0;
    for (const match of source.matchAll(candidate)) {
      const raw = match[0];
      const trimmed = raw.trim().replace(/^[,;·]\s*|\s*[,;·]$/g,'');
      if (!match[1] && !hasMath.test(trimmed)) continue;
      const start = match.index+(match[1]?0:raw.indexOf(trimmed));
      const end = match[1]?match.index+raw.length:start+trimmed.length;
      const span = document.createElement('span');
      span.className = 'math-inline';
      try {
        katex.render(match[1] ?? toLatex(trimmed),span,{output:'mathml',strict:'ignore'});
      } catch {
        continue;
      }
      output.append(source.slice(offset,start),span);
      offset = end;
    }
    if (!offset) return;
    output.append(source.slice(offset));
    node.replaceWith(output);
  }

  function typeset(root) {
    if (root.nodeType===Node.TEXT_NODE) { format(root); return; }
    if (root.nodeType!==Node.ELEMENT_NODE || root.closest('math, .math-inline')) return;
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const texts = [];
    while(walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(format);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof katex==='undefined') return;
    typeset(document.querySelector('main'));
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type==='characterData') format(record.target);
        else record.addedNodes.forEach(typeset);
      }
    });
    observer.observe(document.querySelector('main'),{subtree:true,childList:true,characterData:true});
  });
})();
