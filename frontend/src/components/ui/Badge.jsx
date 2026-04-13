const variants = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  gray: 'badge bg-gray-100 text-gray-700',
};

export default function Badge({ children, variant = 'primary', className = '' }) {
  return (
    <span className={`${variants[variant] || variants.primary} ${className}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    open: { variant: 'primary', label: 'Open' },
    closed: { variant: 'success', label: 'Closed' },
    void: { variant: 'danger', label: 'Void' },
    synced: { variant: 'success', label: 'Synced' },
    pending: { variant: 'warning', label: 'Pending' },
    error: { variant: 'danger', label: 'Error' },
    failed: { variant: 'danger', label: 'Failed' },
  };
  const info = map[status] || { variant: 'gray', label: status };
  return <Badge variant={info.variant}>{info.label}</Badge>;
}
