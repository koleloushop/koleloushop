import { Global, Module } from '@nestjs/common';
import { CustomerPhotoController, MediaController } from './media.controller';
import { MediaService } from './media.service';

@Global()
@Module({ controllers: [MediaController, CustomerPhotoController], providers: [MediaService], exports: [MediaService] })
export class MediaModule {}
