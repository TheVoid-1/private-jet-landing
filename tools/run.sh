cd /home/user/jet; S=/tmp/claude-0/s/649164153378/scratchpad
node tools/shots.mjs 1440x900 & node tools/shots.mjs 390x844 & wait
cd $S/s; montage 1440-{0,.15,.28,.38,.47,.6,.8,1,a,b,c,d}.png -tile 3x -geometry 800x+6+6 ../m1.jpg; montage 390-{0,.15,.28,.38,.47,.6,.8,1,a,b,c,d}.png -tile 6x -geometry 390x+6+6 ../m390.jpg
