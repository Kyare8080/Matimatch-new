// Date utility functions for messaging

export const formatMessageDate = (dateString) => {
  const messageDate = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Reset time to compare just dates
  const messageDay = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yesterdayDay = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

  if (messageDay.getTime() === todayDay.getTime()) {
    return 'Today';
  } else if (messageDay.getTime() === yesterdayDay.getTime()) {
    return 'Yesterday';
  } else {
    // Format as "Mon, Jan 15, 2025"
    return messageDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }
};

export const getDateKey = (dateString) => {
  const date = new Date(dateString);
  return date.toDateString(); // Returns "Mon Jan 15 2025" format for grouping
};

export const shouldShowDateSeparator = (currentMessage, previousMessage) => {
  if (!previousMessage) return true; // Always show for first message

  const currentDate = getDateKey(currentMessage.created_at);
  const previousDate = getDateKey(previousMessage.created_at);

  return currentDate !== previousDate;
};

export const groupMessagesByDate = (messages) => {
  const grouped = [];

  messages.forEach((message, index) => {
    const previousMessage = index > 0 ? messages[index - 1] : null;

    if (shouldShowDateSeparator(message, previousMessage)) {
      grouped.push({
        type: 'date_separator',
        date: formatMessageDate(message.created_at),
        timestamp: message.created_at
      });
    }

    grouped.push({
      type: 'message',
      ...message
    });
  });

  return grouped;
};