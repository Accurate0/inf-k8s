{{- define "k8s-alerts.rules" -}}
{{- range $rule := .rules }}
- alert: {{ $rule.alert }}
  expr: {{ $rule.expr | quote }}
  for: {{ $rule.for }}
  labels:
    severity: {{ $rule.severity }}
    app: {{ $.name }}
    namespace: {{ $.namespace }}
  annotations:
    summary: {{ $rule.summary | quote }}
    {{- with $rule.description }}
    description: {{ . | quote }}
    {{- end }}
{{- end }}
{{- end }}
