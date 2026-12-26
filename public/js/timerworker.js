// Keeps time for timers.js while the page is hidden: a number and how long; it says the number back when the time is up.
self.onmessage = ({ data }) => { setTimeout(() => self.postMessage(data[0]), data[1]); };
