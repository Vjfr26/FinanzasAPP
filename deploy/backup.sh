#!/bin/sh
# Copia diaria. Se escribe con otro nombre y se comprueba antes de darla por buena.
umask 077
while true; do
  file="/backups/finanzas-$(date -u +%Y%m%d-%H%M%S).dump"
  if pg_dump -h db -U finanzas -d finanzas -Fc -f "$file.tmp" && pg_restore --list "$file.tmp" >/dev/null; then
    mv "$file.tmp" "$file"
    echo "Copia creada: $file"
    # Solo se borran copias antiguas cuando hay una nueva correcta.
    find /backups -name 'finanzas-*.dump' -mtime "+${KEEP_DAYS:-14}" -delete
    sleep 86400
  else
    rm -f "$file.tmp"
    echo "ERROR: la copia de seguridad ha fallado. Se reintenta en 10 minutos." >&2
    sleep 600
  fi
done
