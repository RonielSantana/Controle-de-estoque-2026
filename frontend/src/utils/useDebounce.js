import { useEffect, useState } from 'react';

export function useDebounce(valor, atraso = 300) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor.trim()), atraso);
    return () => clearTimeout(t);
  }, [valor, atraso]);
  return v;
}
