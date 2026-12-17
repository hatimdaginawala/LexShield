# backend/chroma_server.py
import os
import chromadb
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Ensure directory exists
os.makedirs("./chroma_data", exist_ok=True)

# ✅ Use PersistentClient — this actually persists to disk
client = chromadb.PersistentClient(path="./chroma_data")

# Get or create collection
try:
    collection = client.get_collection("cyberlaw")
    print(f" Collection 'cyberlaw' loaded: {collection.count()} documents")
except Exception:
    collection = client.create_collection("cyberlaw")
    print(" Collection 'cyberlaw' created")

@app.route('/api/v1/heartbeat', methods=['GET'])
def heartbeat():
    return jsonify({"status": "ok"})

@app.route('/api/v2/heartbeat', methods=['GET'])
def heartbeat_v2():
    return jsonify({"status": "ok"})

@app.route('/api/v2/collections', methods=['GET'])
def list_collections():
    try:
        collections = client.list_collections()
        return jsonify([c.name for c in collections])
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections', methods=['POST'])
def create_collection():
    data = request.json
    try:
        new_collection = client.create_collection(
            name=data['name'],
            metadata=data.get('metadata', {})
        )
        return jsonify({"name": new_collection.name})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections/<collection_name>', methods=['DELETE'])
def delete_collection(collection_name):
    try:
        client.delete_collection(collection_name)
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections/<collection_name>/add', methods=['POST'])
def add_vectors(collection_name):
    data = request.json
    try:
        coll = client.get_collection(collection_name)
        coll.add(
            ids=data['ids'],
            embeddings=data['embeddings'],
            documents=data.get('documents', []),
            metadatas=data.get('metadatas', [])
        )
        return jsonify({"success": True, "count": coll.count()})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections/<collection_name>/query', methods=['POST'])
def query_vectors(collection_name):
    data = request.json
    try:
        coll = client.get_collection(collection_name)
        results = coll.query(
            query_embeddings=data['query_embeddings'],
            n_results=data.get('n_results', 5),
            include=data.get('include', ['documents', 'metadatas', 'distances'])
        )
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections/<collection_name>/get', methods=['POST'])
def get_vectors(collection_name):
    data = request.json
    try:
        coll = client.get_collection(collection_name)
        results = coll.get(
            ids=data.get('ids'),
            include=data.get('include', ['metadatas', 'documents'])
        )
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/v2/collections/<collection_name>/count', methods=['GET'])
def count_vectors(collection_name):
    try:
        coll = client.get_collection(collection_name)
        return jsonify({"count": coll.count()})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    print("\n" + "="*50)
    print("  ChromaDB Server Starting...")
    print("="*50)
    print(f"  Data: ./chroma_data")
    print(f"  URL: http://127.0.0.1:8001")
    print(f"  Collection: cyberlaw")
    print("="*50 + "\n")
    app.run(host="127.0.0.1", port=8001, debug=False)