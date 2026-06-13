import os


if os.environ.get('DJANGO_ENV', 'production').lower() in {'dev', 'development'}:
    from .dev import *  # noqa: F401,F403
else:
    from .prod import *  # noqa: F401,F403
