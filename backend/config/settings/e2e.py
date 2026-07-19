import os

from .dev import *


DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': os.environ.get(
            'DJANGO_DB_PATH',
            '/tmp/smartgarden-playwright.sqlite3',
        ),
    },
}

EMAIL_BACKEND = 'django.core.mail.backends.filebased.EmailBackend'
EMAIL_FILE_PATH = os.environ.get(
    'DJANGO_EMAIL_FILE_PATH',
    '/tmp/smartgarden-playwright-emails',
)
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.MD5PasswordHasher',
]
