# sunsetsail
A webapp to record sailing competitions results and corrected times based on a fleet of boats and their handicaps.  Simple to use - designed for friendly competitions for holiday resorts.

I wrote this when on holiday at Mark Warner in Palairos to help the waterfront staff to track and record sunset sailing races.

The application enables you to:
- have multiple user - each user has their own data which is not shared with any other user
- define a fleet of boats and their handicaps
- define a competition where you can choose the number of discards and select if you want a DNF/DNS to score zero or the maximum
- define competitors by a name (e.g. Mike) and a room number
- define a race which belongs to a competition and contains competitors
- for each race, the competitor is linked to one of the boats in the fleet and their time is input
- the system corrects their time according to the handicap of the boat and creates a scoreboard of the results over multiple races

Please log any Issues and Enhancements.  You're welcome to use this and I hope people do.  It has been packaged as a docker image to make for easy deployment.  A sample .env and docker-compose.yaml is provided to get you started.



