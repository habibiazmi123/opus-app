import requests
import json
import time
import sys

def test_pipeline():
    base_url = "http://localhost:8000/api/v1"
    process_url = f"{base_url}/process"
    
    # YouTube URL provided by user
    video_url = "https://www.youtube.com/watch?v=CIeny3apX2s"
    project_id = "test_project_yt_1"
    
    payload = {
        "video_url": video_url,
        "project_id": project_id
    }
    
    print(f"🚀 Sending request to {process_url}...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(process_url, json=payload)
        response.raise_for_status()
        
        data = response.json()
        job_id = data.get("job_id")
        print(f"\n✅ Job Started! Job ID: {job_id}")
        
        # Poll for status
        print("\n⏳ Polling for status...")
        while True:
            status_url = f"{process_url}/{job_id}"
            try:
                status_res = requests.get(status_url)
                status_res.raise_for_status()
                status_data = status_res.json()
                
                status = status_data.get("status")
                progress = status_data.get("progress")
                message = status_data.get("message")
                
                print(f"Status: {status} | Progress: {progress}% | Message: {message}")
                
                if status == "COMPLETED":
                    print("\n✅ Processing Completed Successfully!")
                    break
                elif status == "FAILED":
                    print(f"\n❌ Processing Failed: {status_data.get('error')}")
                    break
                
                time.sleep(2)
                
            except Exception as e:
                print(f"Error polling status: {e}")
                time.sleep(2)
            
    except requests.exceptions.RequestException as e:
        print(f"\n❌ Request failed: {e}")
        if hasattr(e, 'response') and e.response is not None:
             print(f"Response: {e.response.text}")
        print("Make sure the server is running: python main.py")

if __name__ == "__main__":
    test_pipeline()
