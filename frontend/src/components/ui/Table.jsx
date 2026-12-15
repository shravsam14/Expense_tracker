export function Table({ className = '', children }) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)]">
      <table className={`w-full border-collapse text-left text-sm ${className}`}>
        {children}
      </table>
    </div>
  )
}

export function TableHeader({ className = '', children }) {
  return (
    <thead
      className={`border-b border-[var(--et-border)] bg-[var(--et-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)] ${className}`}
    >
      {children}
    </thead>
  )
}

export function TableBody({ className = '', children }) {
  return <tbody className={`divide-y divide-[var(--et-border)] ${className}`}>{children}</tbody>
}

export function TableRow({ className = '', children, ...props }) {
  return (
    <tr
      className={`transition-colors hover:bg-[var(--et-elevated)]/65 ${className}`}
      {...props}
    >
      {children}
    </tr>
  )
}

export function TableHead({ className = '', children }) {
  return <th className={`px-4 py-3.5 font-semibold whitespace-nowrap ${className}`}>{children}</th>
}

export function TableCell({ className = '', children }) {
  return <td className={`px-4 py-3.5 text-[var(--et-text)] ${className}`}>{children}</td>
}
