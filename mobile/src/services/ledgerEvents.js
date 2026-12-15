const listeners = new Set()
let ledgerRevision = 0

export function emitLedgerUpdated(source = 'transactions') {
  ledgerRevision += 1
  listeners.forEach((listener) => {
    try {
      listener(ledgerRevision, source)
    } catch {
      // Ignore individual subscriber callback errors
    }
  })
}

export function getLedgerRevision() {
  return ledgerRevision
}

export function subscribeLedgerUpdated(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
