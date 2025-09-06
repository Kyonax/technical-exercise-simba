from django.db import models

class Rule(models.Model):
    form_id = models.CharField(max_length=128)
    event = models.CharField(max_length=32)
    field = models.CharField(max_length=128, null=True, blank=True)
    code = models.TextField()
    enabled = models.BooleanField(default=True)
    order = models.IntegerField(default=1000)
    updated_at = models.DateTimeField(auto_now=True)

    def to_dict(self):
        return {
            'id': self.id,
            'form_id': self.form_id,
            'event': self.event,
            'field': self.field,
            'code': self.code,
            'enabled': self.enabled,
            'order': self.order,
            'updated_at': self.updated_at.isoformat(),
        }
