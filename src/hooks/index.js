import { useState, useEffect, useCallback } from 'react';

/**
 * Hook genérico para operaciones CRUD
 * @param {Function} fetchFn - Función del service que retorna los datos
 * @param {Array} deps - Dependencias para re-fetch
 */
export function useData(fetchFn, deps = []) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFn();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch, setData };
}

/**
 * Hook para formularios con validación simple
 */
export function useForm(initialValues, validationRules = {}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setValues((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  }, [errors]);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validate(name);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values]);

  const validate = (fieldName) => {
    if (!validationRules[fieldName]) return true;
    const rule = validationRules[fieldName];
    let error = '';
    if (rule.required && !values[fieldName]) error = 'Este campo es requerido';
    else if (rule.minLength && values[fieldName]?.length < rule.minLength)
      error = `Mínimo ${rule.minLength} caracteres`;
    else if (rule.pattern && !rule.pattern.test(values[fieldName]))
      error = rule.message || 'Formato inválido';
    setErrors((prev) => ({ ...prev, [fieldName]: error }));
    return !error;
  };

  const validateAll = () => {
    let valid = true;
    Object.keys(validationRules).forEach((field) => {
      if (!validate(field)) valid = false;
    });
    return valid;
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  };

  const setFieldValue = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  return {
    values, errors, touched,
    handleChange, handleBlur,
    validateAll, reset, setFieldValue,
    setValues,
  };
}

/**
 * Hook para búsqueda con debounce
 */
export function useSearch(data, searchFields) {
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? data.filter((item) =>
        searchFields.some((field) =>
          String(item[field] ?? '').toLowerCase().includes(query.toLowerCase())
        )
      )
    : data;

  return { query, setQuery, filtered };
}

/**
 * Hook para paginación
 */
export function usePagination(data, perPage = 10) {
  const [page, setPage] = useState(1);
  const total = Math.ceil(data.length / perPage);
  const paginated = data.slice((page - 1) * perPage, page * perPage);

  const goTo = (p) => setPage(Math.max(1, Math.min(p, total)));
  const next = () => goTo(page + 1);
  const prev = () => goTo(page - 1);

  // Reset page when data changes
  useEffect(() => { setPage(1); }, [data.length]);

  return { page, total, paginated, goTo, next, prev };
}
