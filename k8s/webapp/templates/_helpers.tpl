{{- define "webapp.dbSecret" -}}
{{- default (printf "%s-db" .Release.Name) .Values.postgres.existingSecret -}}
{{- end -}}
