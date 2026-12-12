// Ищем те же подстроки, что String.includes, за один проход по каждому файлу.
// Совпадения могут перекрываться, например «123-8» и «23-8».
export function referenceMatcher(keys) {
  const root = new Map();
  for (const key of keys) {
    let node = root;
    for (let i = 0; i < key.length; i++) {
      const code = key.charCodeAt(i);
      if (!node.has(code)) node.set(code, new Map());
      node = node.get(code);
    }
    node.set(-1, key);
  }
  return (text) => {
    const found = new Set();
    if (root.has(-1)) found.add('');
    for (let i = 0; i < text.length; i++) {
      let node = root.get(text.charCodeAt(i));
      for (let j = i + 1; node; j++) {
        if (node.has(-1)) found.add(node.get(-1));
        node = node.get(text.charCodeAt(j));
      }
    }
    return found;
  };
}
