import boto3
from botocore.exceptions import ClientError
import logging
import os
from app.config import settings

class StorageService:
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            endpoint_url=f"{'https' if settings.MINIO_USE_SSL else 'http'}://{settings.MINIO_ENDPOINT}",
            aws_access_key_id=settings.MINIO_ACCESS_KEY,
            aws_secret_access_key=settings.MINIO_SECRET_KEY,
            config=boto3.session.Config(signature_version='s3v4')
        )
        self.logger = logging.getLogger(__name__)

    def download_file(self, bucket, key, local_path):
        """Download a file from S3 to local path."""
        try:
            self.logger.info(f"Downloading {key} from {bucket} to {local_path}")
            self.s3_client.download_file(bucket, key, local_path)
            return True
        except ClientError as e:
            self.logger.error(f"Error downloading file: {e}")
            raise e

    def upload_file(self, local_path, bucket, key, content_type=None):
        """Upload a file from local path to S3."""
        try:
            extra_args = {}
            if content_type:
                extra_args['ContentType'] = content_type
                
            self.logger.info(f"Uploading {local_path} to {bucket}/{key}")
            self.s3_client.upload_file(local_path, bucket, key, ExtraArgs=extra_args)
            return self.get_public_url(bucket, key)
        except ClientError as e:
            self.logger.error(f"Error uploading file: {e}")
            raise e

    def get_public_url(self, bucket, key):
        """Construct public URL for the file."""
        protocol = 'https' if settings.MINIO_USE_SSL else 'http'
        return f"{protocol}://{settings.MINIO_ENDPOINT}/{bucket}/{key}"
