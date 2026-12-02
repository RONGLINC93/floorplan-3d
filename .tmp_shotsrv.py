import base64, http.server, os
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        n=int(self.headers.get('Content-Length') or 0)
        data=self.rfile.read(n).decode('utf-8','ignore')
        if data.startswith('data:image'):
            raw=base64.b64decode(data.split(',',1)[1]); open(os.path.join('.workbuddy',self.path.strip('/') or 'shot.jpg'),'wb').write(raw)
        self.send_response(200); self.send_header('Access-Control-Allow-Origin','*'); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self,*a): pass
os.makedirs('.workbuddy',exist_ok=True)
http.server.HTTPServer(('127.0.0.1',8794),H).serve_forever()
