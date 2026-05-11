from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.urls import reverse
from django.conf import settings
from django_rest_passwordreset.signals import reset_password_token_created


def password_reset_token_created(sender, instance, reset_password_token, **kwargs):
    user = reset_password_token.user
    email = user.email
    
    # Construire l'URL de reset avec le token
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    reset_password_url = f"{frontend_url}/reset-password?token={reset_password_token.key}"
    
    context = {
        'current_user': user,
        'username': user.username,
        'email': user.email,
        'reset_password_url': reset_password_url,
    }
    
    subject = "Réinitialisation de votre mot de passe - SmartGarden"
    
    # Rendre les templates
    text_content = render_to_string('password_reset_email.txt', context)
    html_content = render_to_string('password_reset_email.html', context)
    
    # Envoyer l'email
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_content,
        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@smartgarden.com'),
        to=[email],
    )
    msg.attach_alternative(html_content, "text/html")
    msg.send(fail_silently=False)


# Enregistrer le signal
reset_password_token_created.connect(password_reset_token_created)