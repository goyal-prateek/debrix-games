function handler(event) {
  var request = event.request;
  var lastSegment = request.uri.substring(request.uri.lastIndexOf('/') + 1);
  if (request.uri.endsWith('/')) {
    request.uri += 'index.html';
  } else if (lastSegment.indexOf('.') === -1) {
    request.uri += '/index.html';
  }
  return request;
}
