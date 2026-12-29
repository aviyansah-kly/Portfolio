CXXFLAGS = -O3 -march=native -ffast-math -std=c++17 -fopenmp
LDLIBS = -lembree4

atlas: atlas.cpp
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) $< $(LDLIBS) -o $@

.PHONY: buildings maps plates motion posters plans film
buildings: atlas
	./atlas ../public buildings
maps: atlas
	mkdir -p output
	./atlas output maps
plans:
	for f in output/map*.ppm; do \
	  convert $$f -quality 80 ../public/maps/$$(basename $$f .ppm).webp; \
	done
plates motion:
	node record.mjs $@
posters:
	for i in 0 1 2; do \
	  convert output/relief-$$i.png -quality 90 ../public/maps/relief-$$i.webp; \
	  convert output/pocket-$$i.png -resize 1060x -quality 86 ../public/maps/pocket-$$i.webp; \
	done
film:
	ffmpeg -y -loglevel error -framerate 24 -i output/f%03d.jpg -an -c:v libvpx-vp9 -pix_fmt yuv420p -crf 40 -b:v 0 -cpu-used 3 -threads 6 -row-mt 1 -g 8 ../public/maps/relief.webm
