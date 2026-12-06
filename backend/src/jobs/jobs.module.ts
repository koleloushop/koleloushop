import { BadRequestException, Controller, Module, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Can } from '../common/decorators';
import { AdminModule } from '../modules/admin/admin.module';
import { MarketingModule } from '../modules/marketing/marketing.module';
import { JOB_NAMES, JobName, JobsService } from './jobs.service';

@ApiTags('Admin - Taches automatiques')
@ApiBearerAuth()
@Controller('admin/jobs')
class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Can('settings.manage') @Post(':name/run')
  run(@Param('name') name: string) {
    if (!JOB_NAMES.includes(name as JobName)) throw new BadRequestException(`Taches : ${JOB_NAMES.join(', ')}`);
    return this.jobs.run(name as JobName);
  }
}

@Module({ imports: [AdminModule, MarketingModule], controllers: [JobsController], providers: [JobsService], exports: [JobsService] })
export class JobsModule {}
