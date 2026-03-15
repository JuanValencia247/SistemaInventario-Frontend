import { useState } from 'react';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge
} from '../../components/ui';
import { useSearch, usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import styles from './CRUDPage.module.css';

/**
 * Página CRUD genérica — usada por Materias, Proveedores, etc.
 * Props:
 *  - title: string
 *  - columns: { key, label, render? }[]
 *  - fields: { name, label, type, required, options? }[]
 *  - searchFields: string[]
 *  - initialData: object[]
 *  - emptyValues: object  (valores por defecto del formulario)
 *  - canAdd/canEdit/canDelete: boolean
 */
export default function CRUDPage({
  title,
  columns,
  fields,
  searchFields,
  initialData = [],
  emptyValues = {},
  canAdd = true,
  canEdit = true,
  canDelete = true,
}) {
  const [data, setData] = useState(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyValues);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [errors, setErrors] = useState({});

  const { query, setQuery, filtered } = useSearch(data, searchFields);
  const { page, total, paginated, goTo } = usePagination(filtered, 8);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyValues);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...row });
    setErrors({});
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    fields.forEach((f) => {
      if (f.required && !form[f.name]) errs[f.name] = 'Campo requerido';
    });
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSave = () => {
    if (!validate()) return;
    if (editing) {
      setData((prev) => prev.map((r) => (r.id === editing.id ? { ...form } : r)));
    } else {
      setData((prev) => [...prev, { ...form, id: Date.now() }]);
    }
    setModalOpen(false);
  };

  const handleDelete = () => {
    setData((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className={styles.page}>
      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar value={query} onChange={setQuery} placeholder={`Buscar ${title.toLowerCase()}...`} />
              <Button
                variant="ghost"
                size="sm"
                icon={<ExportIcon />}
                onClick={() => downloadCSV(data, `${title}.csv`)}
              >
                Exportar
              </Button>
              {canAdd && (
                <Button variant="accent" size="sm" icon={<AddIcon />} onClick={openAdd}>
                  Agregar
                </Button>
              )}
            </div>
          }
        >
          {title} <span className={styles.count}>({filtered.length})</span>
        </CardHeader>

        <Table
          columns={columns}
          data={paginated}
          onEdit={canEdit ? openEdit : null}
          onDelete={canDelete ? setDeleteTarget : null}
        />

        <Pagination page={page} total={total} onPage={goTo} />
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Editar ${title}` : `Agregar ${title}`}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" onClick={handleSave}>
              {editing ? 'Guardar cambios' : 'Agregar'}
            </Button>
          </>
        }
      >
        <div className={styles.formGrid}>
          {fields.map((f) => (
            <Field key={f.name} label={f.label} error={errors[f.name]} required={f.required}>
              {f.type === 'select' ? (
                <Select name={f.name} value={form[f.name] ?? ''} onChange={handleChange} error={errors[f.name]}>
                  <option value="">Seleccionar...</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              ) : (
                <Input
                  type={f.type || 'text'}
                  name={f.name}
                  value={form[f.name] ?? ''}
                  onChange={handleChange}
                  placeholder={f.placeholder}
                  error={errors[f.name]}
                />
              )}
            </Field>
          ))}
        </div>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar este registro de ${title.toLowerCase()}? Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function AddIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" /></svg>;
}
function ExportIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" /></svg>;
}
