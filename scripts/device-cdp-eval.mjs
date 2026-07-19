const expression = process.argv.slice(2).join(' ');

if (!expression) {
  console.error('Usage: node scripts/device-cdp-eval.mjs <JavaScript expression>');
  process.exit(2);
}

const targets = await fetch('http://127.0.0.1:9222/json').then((response) => response.json());
const target = targets.find((item) => item.type === 'page' && item.webSocketDebuggerUrl);

if (!target) {
  console.error('No debuggable WebView target found on port 9222.');
  process.exit(3);
}

const socket = new WebSocket(target.webSocketDebuggerUrl);
const requestId = 1;
const timeout = setTimeout(() => {
  console.error('CDP evaluation timed out.');
  socket.close();
  process.exit(4);
}, 10_000);

socket.addEventListener('open', () => {
  socket.send(JSON.stringify({
    id: requestId,
    method: 'Runtime.evaluate',
    params: {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    },
  }));
});

socket.addEventListener('message', (event) => {
  const message = JSON.parse(String(event.data));
  if (message.id !== requestId) return;

  clearTimeout(timeout);
  if (message.error || message.result?.exceptionDetails) {
    console.error(JSON.stringify(message.error ?? message.result.exceptionDetails, null, 2));
    socket.close();
    process.exit(1);
  }

  const result = message.result?.result;
  console.log(JSON.stringify(result?.value ?? result?.description ?? null));
  socket.close();
});

socket.addEventListener('error', (event) => {
  clearTimeout(timeout);
  console.error(event.message || 'CDP WebSocket error');
  process.exit(1);
});
