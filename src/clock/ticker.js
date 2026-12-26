// Browsers slow page timers right down in background tabs. A worker keeps its pace, so timers end on time.
setInterval(() => postMessage(0), 250)
