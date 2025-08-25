from flask import Flask, render_template, jsonify, request
import sqlite3
import os
from datetime import datetime
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

COLORS = [
    '#FF0000', '#00FF00', '#0000FF', '#FFFF00',
    '#FF00FF', '#00FFFF', '#FFFFFF', '#000000',
    '#FFA500', '#800080', '#008000', '#FFC0CB',
    '#A52A2A', '#808080', '#FFD700', '#ADD8E6'
]

CANVAS_WIDTH = 100
CANVAS_HEIGHT = 100

def init_db():
    if not os.path.exists('pix.db'):
        conn = sqlite3.connect('pix.db')
        c = conn.cursor()
        c.execute('''CREATE TABLE pixels
                     (x INTEGER, y INTEGER, color TEXT, updated_at TIMESTAMP)''')
        c.execute('''CREATE INDEX idx_coords ON pixels (x, y)''')
        conn.commit()
        conn.close()

def get_db():
    conn = sqlite3.connect('pix.db')
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index():
    return render_template('index.html', colors=COLORS)

@app.route('/api/pixels')
def get_pixels():
    """Получение всех пикселей"""
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT x, y, color FROM pixels")
    pixels = {f"{row['x']},{row['y']}": row['color'] for row in c.fetchall()}
    conn.close()
    return jsonify(pixels)

@app.route('/api/pixel', methods=['POST'])
def set_pixel():
    data = request.get_json()
    x = data.get('x')
    y = data.get('y')
    color = data.get('color')
    
    if x is None or y is None or color is None:
        return jsonify({'error': 'Missing parameters'}), 400
    
    if not (0 <= x < CANVAS_WIDTH and 0 <= y < CANVAS_HEIGHT):
        return jsonify({'error': 'Coordinates out of bounds'}), 400
    
    if color not in COLORS:
        return jsonify({'error': 'Invalid color'}), 400
    
    conn = get_db()
    c = conn.cursor()
    
    c.execute("SELECT * FROM pixels WHERE x = ? AND y = ?", (x, y))
    existing = c.fetchone()
    
    if existing:
        c.execute("UPDATE pixels SET color = ?, updated_at = ? WHERE x = ? AND y = ?", 
                 (color, datetime.now(), x, y))
    else:
        c.execute("INSERT INTO pixels (x, y, color, updated_at) VALUES (?, ?, ?, ?)",
                 (x, y, color, datetime.now()))
    
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)