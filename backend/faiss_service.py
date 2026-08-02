# backend/faiss_service.py
import faiss
import numpy as np
import json
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import logging

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Configuration
INDEX_PATH = "./vectors/faiss.index"
ID_PATH = "./vectors/faiss_ids.json"
DIMENSION = 768

# Global variables
index = None
document_ids = []

def ensure_directories():
    """Ensure vectors directory exists"""
    os.makedirs("./vectors", exist_ok=True)

def load_index():
    """Load existing FAISS index or create new one"""
    global index, document_ids
    
    ensure_directories()
    
    if os.path.exists(INDEX_PATH) and os.path.exists(ID_PATH):
        try:
            # Load index
            index = faiss.read_index(INDEX_PATH)
            
            # Load document IDs
            with open(ID_PATH, 'r') as f:
                document_ids = json.load(f)
            
            logger.info(f"Loaded index with {index.ntotal} vectors")
            logger.info(f"Loaded {len(document_ids)} document IDs")
        except Exception as e:
            logger.error(f"Error loading index: {e}")
            index = faiss.IndexFlatL2(DIMENSION)
            document_ids = []
    else:
        # Create new index
        index = faiss.IndexFlatL2(DIMENSION)
        document_ids = []
        logger.info("Created new FAISS index")
    
    return index

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'totalVectors': index.ntotal if index else 0,
        'documentIds': len(document_ids),
        'dimension': DIMENSION
    })

@app.route('/add', methods=['POST'])
def add_vectors():
    """Add vectors to the index"""
    global index, document_ids
    
    try:
        data = request.json
        vectors = data.get('vectors', [])
        ids = data.get('ids', [])
        
        if not vectors or not ids:
            return jsonify({'error': 'Missing vectors or ids'}), 400
        
        if len(vectors) != len(ids):
            return jsonify({'error': 'Vectors and ids length mismatch'}), 400
        
        # Convert to numpy array
        vectors_array = np.array(vectors).astype('float32')
        
        # Add to index
        index.add(vectors_array)
        document_ids.extend(ids)
        
        # Save to disk
        faiss.write_index(index, INDEX_PATH)
        with open(ID_PATH, 'w') as f:
            json.dump(document_ids, f)
        
        logger.info(f"Added {len(ids)} vectors. Total: {index.ntotal}")
        
        return jsonify({
            'success': True,
            'added': len(ids),
            'total': index.ntotal
        })
    
    except Exception as e:
        logger.error(f"Error adding vectors: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/search', methods=['POST'])
def search():
    """Search for similar vectors"""
    try:
        data = request.json
        vector = data.get('vector', [])
        k = data.get('k', 5)
        
        if not vector:
            return jsonify({'error': 'Missing vector'}), 400
        
        if index.ntotal == 0:
            return jsonify({'results': [], 'total': 0})
        
        # Convert to numpy array
        vector_array = np.array(vector).astype('float32').reshape(1, -1)
        
        # Search
        distances, labels = index.search(vector_array, min(k, index.ntotal))
        
        results = []
        for i, label in enumerate(labels[0]):
            if label >= 0 and label < len(document_ids):
                # Convert distance to similarity score (0-1 range)
                distance = float(distances[0][i])
                similarity = 1 / (1 + distance)
                
                results.append({
                    'documentId': document_ids[label],
                    'distance': distance,
                    'similarity': similarity
                })
        
        return jsonify({
            'results': results,
            'total': len(results)
        })
    
    except Exception as e:
        logger.error(f"Error searching: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/status', methods=['GET'])
def status():
    """Get index status"""
    return jsonify({
        'isLoaded': index is not None,
        'totalVectors': index.ntotal if index else 0,
        'dimension': DIMENSION,
        'documentIdsCount': len(document_ids),
        'indexPath': INDEX_PATH,
        'idPath': ID_PATH
    })

@app.route('/clear', methods=['POST'])
def clear():
    """Clear the index"""
    global index, document_ids
    
    try:
        index = faiss.IndexFlatL2(DIMENSION)
        document_ids = []
        
        if os.path.exists(INDEX_PATH):
            os.remove(INDEX_PATH)
        if os.path.exists(ID_PATH):
            os.remove(ID_PATH)
        
        logger.info("Index cleared")
        return jsonify({'success': True})
    
    except Exception as e:
        logger.error(f"Error clearing index: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/count', methods=['GET'])
def count():
    """Get vector count"""
    return jsonify({'count': index.ntotal if index else 0})

if __name__ == '__main__':
    # Load index on startup
    load_index()
    
    # Start server
    port = int(os.environ.get('FAISS_PORT', 5001))
    logger.info(f"Starting FAISS service on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False)