export const getScheduledDateTime = (dateValue, timeValue) => {
  const dateParts = String(dateValue || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateParts) return null

  const year = Number(dateParts[1])
  const month = Number(dateParts[2])
  const day = Number(dateParts[3])
  let hours = 0
  let minutes = 0

  if (timeValue) {
    const timeParts = String(timeValue).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
    if (!timeParts) return null

    hours = Number(timeParts[1])
    minutes = Number(timeParts[2])
    const meridiem = timeParts[3]?.toUpperCase()
    if (minutes > 59 || (meridiem && (hours < 1 || hours > 12)) || (!meridiem && hours > 23)) return null
    if (meridiem === 'PM' && hours < 12) hours += 12
    if (meridiem === 'AM' && hours === 12) hours = 0
  }

  const scheduledAt = new Date(year, month - 1, day, hours, minutes, 0, 0)
  if (
    scheduledAt.getFullYear() !== year ||
    scheduledAt.getMonth() !== month - 1 ||
    scheduledAt.getDate() !== day
  ) return null
  return scheduledAt
}
