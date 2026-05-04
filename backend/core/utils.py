from datetime import datetime


def format_datetime(value: datetime) -> str:
    """Format datetime for API response."""
    if value:
        return value.isoformat()
    return None


def parse_time(time_str: str) -> datetime.time:
    """Parse time string to datetime.time object."""
    return datetime.strptime(time_str, '%H:%M').time()


def is_valid_schedule_day(day: int) -> bool:
    """Check if day is valid (0-6 for Monday-Sunday)."""
    return 0 <= day <= 6