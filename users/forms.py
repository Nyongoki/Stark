from django.contrib.auth.forms import UserChangeForm, UserCreationForm

from users.models import User


class AdminUserCreationForm(UserCreationForm):
    class Meta(UserCreationForm.Meta):
        model = User
        fields = ('email',)

    def save(self, commit=True):
        self.instance.username = User.objects.create_username()
        return super().save(commit=commit)


class AdminUserChangeForm(UserChangeForm):
    class Meta(UserChangeForm.Meta):
        model = User
        fields = '__all__'
