#!/bin/bash
set -eu
export PYTHONPATH=tests
d=.agent/skydash-kit
SPARSE=1 DENSE=0:156:2,468:708:2 python3 "$d/visual-inspector/capture.py" final "$d/reports/ward-0-corner.json" 0 960 120 640
python3 "$d/visual-inspector/review.py" final 960
mkdir -p ../frames/edit
for n in $(seq 0 197);do
 if [ "$n" -lt 78 ];then i=$((n*2));else i=$((468+(n-78)*2));fi
 cp "../frames/final/$(printf '%05d' "$i").jpg" "../frames/edit/$(printf '%03d' "$n").jpg"
done
ffmpeg -loglevel error -y -framerate 30 -i ../frames/boot/%03d.jpg -framerate 30 -i ../frames/edit/%03d.jpg -filter_complex '[0:v]scale=800:450,setsar=1,format=yuv420p[b];[1:v]scale=800:450:flags=lanczos,setsar=1,format=yuv420p[g];[b][g]concat=n=2:v=1:a=0[v]' -map '[v]' -c:v libx264 -threads 3 -crf 16 -movflags faststart -an ../deliver/Skydash-6.0-Preview.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,duration ../deliver/Skydash-6.0-Preview.mp4
