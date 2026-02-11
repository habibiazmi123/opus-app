import { Controller, Get, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { ClipsService } from './clips.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateClipDto } from '@viralclip/shared';

@UseGuards(JwtAuthGuard)
@Controller('clips')
export class ClipsController {
  constructor(private readonly clipsService: ClipsService) {}

  @Get()
  findAll(@Query('projectId') projectId: string) {
    return this.clipsService.findByProject(projectId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clipsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateClipDto: UpdateClipDto) {
    return this.clipsService.update(id, updateClipDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.clipsService.remove(id);
  }

  @Get(':id/download')
  download(@Param('id') id: string) {
    return this.clipsService.getDownloadUrl(id);
  }
}
