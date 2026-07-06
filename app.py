import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
NAMESPACE = {"atom": "http://www.w3.org/2005/Atom"}

def fetch_and_parse_feed():
    try:
        # Create a request with a User-Agent header
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
        
        root = ET.fromstring(xml_data)
        entries = []
        
        for entry_node in root.findall("atom:entry", NAMESPACE):
            title = entry_node.find("atom:title", NAMESPACE)
            title_text = title.text if title is not None else "Unknown Date"
            
            updated = entry_node.find("atom:updated", NAMESPACE)
            updated_text = updated.text if updated is not None else ""
            
            link_node = entry_node.find("atom:link[@rel='alternate']", NAMESPACE)
            if link_node is None:
                link_node = entry_node.find("atom:link", NAMESPACE)
            link_href = link_node.attrib.get("href", "") if link_node is not None else ""
            
            content_node = entry_node.find("atom:content", NAMESPACE)
            content_html = content_node.text if content_node is not None else ""
            
            # Split items inside the entry content by <h3> tags
            items = []
            parts = re.split(r'<h3>(.*?)</h3>', content_html)
            if len(parts) > 1:
                for i in range(1, len(parts), 2):
                    item_type = parts[i].strip()
                    item_body = parts[i+1].strip() if i+1 < len(parts) else ""
                    # Create a unique ID for referencing/selection
                    # Combining date and index
                    safe_date = re.sub(r'[^a-zA-Z0-9]', '', title_text)
                    item_id = f"bq-{safe_date}-{i//2}"
                    items.append({
                        "id": item_id,
                        "type": item_type,
                        "description": item_body
                    })
            else:
                safe_date = re.sub(r'[^a-zA-Z0-9]', '', title_text)
                item_id = f"bq-{safe_date}-0"
                items.append({
                    "id": item_id,
                    "type": "General",
                    "description": content_html
                })
                
            entries.append({
                "date": title_text,
                "updated": updated_text,
                "link": link_href,
                "items": items
            })
            
        return {"success": True, "entries": entries}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/feed")
def get_feed():
    result = fetch_and_parse_feed()
    return jsonify(result)

if __name__ == "__main__":
    # Standard Flask port
    app.run(debug=True, host="0.0.0.0", port=5000)
