from django.db import models


class LowercaseEmailField(models.EmailField):
    """Stores and looks up emails in lower case, so case never matters."""

    def to_python(self, value):
        value = super().to_python(value)
        return value.lower() if isinstance(value, str) else value

    def pre_save(self, model_instance, add):
        value = self.to_python(super().pre_save(model_instance, add))
        setattr(model_instance, self.attname, value)
        return value
