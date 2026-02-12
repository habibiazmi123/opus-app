import urllib.request
import json
import os
import sys

def test_pipeline():
    url = "http://localhost:8000/api/v1/process"
    video_path = os.path.abspath("sample_video.mp4")
    
    if not os.path.exists(video_path):
        print("❌ sample_video.mp4 not found! Run download_sample.py first.")
        return

    payload = {
        "video_url": video_path,
        "project_id": "test_project_124"
    }
    
    print(f"🚀 Sending request to {url}...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        req = urllib.request.Request(
            url, 
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        
        with urllib.request.urlopen(req) as response:
            status = response.status
            body = response.read().decode('utf-8')
            
            print(f"\n✅ Response Status: {status}")
            print(f"Response Body: {body}")
            print("\nCheck the Uvicorn server logs to see the processing pipeline in action!")
            
    except urllib.error.URLError as e:
        print(f"\n❌ Connection failed: {e}")
        print("Make sure the server is running: uvicorn main:app --reload")

if __name__ == "__main__":
    test_pipeline()
