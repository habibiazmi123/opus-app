import urllib.request
import os

def download_sample_video():
    # Using a Google sample video that definitely has audio
    url = "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
    output_path = "sample_video.mp4"
    
    if os.path.exists(output_path):
        print(f"Sample video already exists at {output_path}")
        return output_path
        
    print(f"Downloading sample video from {url}...")
    try:
        urllib.request.urlretrieve(url, output_path)
        print(f"Download complete: {output_path}")
        return output_path
    except Exception as e:
        print(f"Failed to download: {e}")
        return None

if __name__ == "__main__":
    download_sample_video()
