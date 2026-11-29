import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { KeywordsRepository } from './keywords.repository';
import { ProblemMatcherService } from './problem-matcher.service';
import { VisionService } from './vision.service';

@Module({
  imports: [HttpModule],
  providers: [VisionService, KeywordsRepository, ProblemMatcherService],
  exports: [VisionService, ProblemMatcherService],
})
export class VisionModule {}
