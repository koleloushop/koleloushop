import { Global, Module } from '@nestjs/common';
import { CustomerPhotoController, MediaController } from './media.controller';
import { MediaService } from './media.service';
import { VideoUploadService } from './video-upload.service';

@Global()
@Module({ controllers: [MediaController, CustomerPhotoController], providers: [MediaService, VideoUploadService], exports: [MediaService] })
export class MediaModule {}
