CXXFLAGS = -O3 -march=native -ffast-math -std=c++17 -fopenmp
LDLIBS = -lembree4

atlas: atlas.cpp
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) $< $(LDLIBS) -o $@

.PHONY: plates maps motion draft
plates maps motion draft: atlas
	mkdir -p output
	./atlas output $@

.PHONY: posters plans film
posters:
	for i in 0 1 2; do \
	  convert output/p$$i.ppm -quality 87 ../public/maps/plate-$$i.webp; \
	  convert output/p$$i.ppm -resize 860x760 -quality 84 ../public/maps/small-$$i.webp; \
	done
plans:
	for f in output/map*.ppm; do \
	  convert $$f -quality 80 ../public/maps/$$(basename $$f .ppm).webp; \
	done
film:
	ffmpeg -y -loglevel error -framerate 24 -i output/f%03d.ppm -vf 'scale=860:760:flags=lanczos' -an -c:v libvpx-vp9 -crf 41 -b:v 0 -cpu-used 2 -row-mt 1 -threads 7 -g 9 -pix_fmt yuv420p ../public/maps/approach.webm
